import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import {
  REJECT_REASON,
  SALES_ORDER_ERROR_CODE,
  SALES_ORDER_MEMO_MAX_LENGTH,
  SALES_ORDER_REASON_LABEL,
  type RejectReason,
} from '@/features/salesOrders/model/salesOrder.constants'
import type { SalesOrderDetail } from '@/features/salesOrders/model/salesOrder.types'
import { useRejectSalesOrder } from '@/features/salesOrders/model/salesOrderQueries'
import {
  salesOrderRejectFormSchema,
  type SalesOrderRejectFormValues,
} from '@/features/salesOrders/model/salesOrderRejectForm.schema'
import { isApiError } from '@/shared/api/apiError'
import { toast } from '@/shared/ui'

// 사유 선택지 (명세 순서)
const REJECT_REASONS: readonly RejectReason[] = [
  REJECT_REASON.OUT_OF_STOCK,
  REJECT_REASON.POLICY_VIOLATION,
  REJECT_REASON.DUPLICATE_REQUEST,
  REJECT_REASON.OTHER,
]

type UseSalesOrderRejectModalViewModelParams = {
  order: SalesOrderDetail
  // 가용 재고가 부족한 라인이 있으면 '재고 부족'을 미리 골라 둔다
  hasShortage: boolean
  onClose: () => void
}

// 발주 요청 거절 (재고 변동 없음, 되돌리기 x)
export function useSalesOrderRejectModalViewModel({
  order,
  hasShortage,
  onClose,
}: UseSalesOrderRejectModalViewModelParams) {
  // 1. 훅
  const rejectOrder = useRejectSalesOrder()
  const form = useForm<SalesOrderRejectFormValues>({
    resolver: zodResolver(salesOrderRejectFormSchema),
    defaultValues: { reasonCode: hasShortage ? REJECT_REASON.OUT_OF_STOCK : '', memo: '' },
  })
  const { control, formState, setError, setValue, register } = form
  const reasonCode = useWatch({ control, name: 'reasonCode' })
  const memo = useWatch({ control, name: 'memo' }) ?? ''

  // 2. 계산값
  const isBusy = rejectOrder.isPending
  const isMemoRequired = reasonCode === REJECT_REASON.OTHER

  // 3. 동작
  // 거절 후에는 상세에 머물러 다시 조회 (캐시 무효화)
  const submit = form.handleSubmit((values) => {
    if (isBusy || values.reasonCode === '') return
    rejectOrder.mutate(
      {
        salesOrderId: order.id,
        request: {
          version: order.version,
          reasonCode: values.reasonCode,
          memo: values.memo.trim() || undefined,
        },
      },
      {
        onSuccess: (summary) => {
          toast.success(`${summary.orderNumber} 거절 처리되었습니다`)
          onClose()
        },
        onError: (error) => {
          if (!isApiError(error)) {
            toast.error('거절하지 못했습니다.')
            return
          }
          if (error.code === SALES_ORDER_ERROR_CODE.MEMO_REQUIRED) {
            setError('memo', { message: error.message }, { shouldFocus: true })
            return
          }
          // 이미 처리됐거나 다른 사람이 먼저 바꿈(409), 없는 주문(404): 상세를 새로 받는다
          toast.error(error.message)
          onClose()
        },
      },
    )
  })

  return {
    orderNumber: order.orderNumber,
    // 처음엔 '사유 선택' (재고 부족 라인이 있으면 '재고 부족')
    reasonOptions: [
      { value: '' as const, label: '사유 선택' },
      ...REJECT_REASONS.map((reason) => ({
        value: reason,
        label: SALES_ORDER_REASON_LABEL[reason],
      })),
    ],
    reasonCode: reasonCode ?? '',
    changeReasonCode: (next: SalesOrderRejectFormValues['reasonCode']) =>
      setValue('reasonCode', next, { shouldValidate: formState.isSubmitted }),
    reasonError: formState.errors.reasonCode?.message,
    // 재고 부족 라인이 있어 미리 골랐다는 안내
    isReasonSuggested: hasShortage && reasonCode === REJECT_REASON.OUT_OF_STOCK,
    memoField: register('memo'),
    memoLabelNote: isMemoRequired ? '(기타 선택 시 필수)' : '(선택)',
    isMemoRequired,
    memoError: formState.errors.memo?.message,
    memoCounter: `${memo.length}/${SALES_ORDER_MEMO_MAX_LENGTH}`,
    memoMaxLength: SALES_ORDER_MEMO_MAX_LENGTH,
    isBusy,
    submit,
    requestClose: () => {
      if (!isBusy) onClose()
    },
  }
}
