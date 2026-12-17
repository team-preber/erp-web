import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import {
  BRANCH_CANCEL_REASONS,
  CANCEL_REASON,
  HQ_CANCEL_REASONS,
  SALES_ORDER_ERROR_CODE,
  SALES_ORDER_MEMO_MAX_LENGTH,
  SALES_ORDER_REASON_LABEL,
  type CancelReason,
} from '@/features/salesOrders/model/salesOrder.constants'
import type { SalesOrderDetail } from '@/features/salesOrders/model/salesOrder.types'
import {
  SALES_ORDER_CANCEL_FORM_DEFAULT_VALUES,
  salesOrderCancelFormSchema,
  type SalesOrderCancelFormValues,
} from '@/features/salesOrders/model/salesOrderCancelForm.schema'
import { useCancelSalesOrder } from '@/features/salesOrders/model/salesOrderQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { TENANCY_TYPE } from '@/shared/auth/types'
import { toast } from '@/shared/ui'

type UseSalesOrderCancelModalViewModelParams = {
  order: SalesOrderDetail
  onClose: () => void
}

export function useSalesOrderCancelModalViewModel({
  order,
  onClose,
}: UseSalesOrderCancelModalViewModelParams) {
  // 1. 훅
  const isBranch = useAuthStore((state) => state.user?.tenancy.type === TENANCY_TYPE.BRANCH)
  const cancelOrder = useCancelSalesOrder()
  const form = useForm<SalesOrderCancelFormValues>({
    resolver: zodResolver(salesOrderCancelFormSchema),
    defaultValues: SALES_ORDER_CANCEL_FORM_DEFAULT_VALUES,
  })
  const { control, formState, register, setError, setValue } = form
  const reasonCode = useWatch({ control, name: 'reasonCode' })
  const memo = useWatch({ control, name: 'memo' }) ?? ''

  // 2. 계산값
  const isBusy = cancelOrder.isPending
  const reasons = isBranch ? BRANCH_CANCEL_REASONS : HQ_CANCEL_REASONS
  const isMemoRequired = reasonCode === CANCEL_REASON.OTHER

  // 3. 동작
  // 사유 선택: 첫 제출 전에는 검증하지 않고, 제출 후에는 바로 검증 (컨벤션: onSubmit → onChange)
  const changeReason = (next: CancelReason | '') =>
    setValue('reasonCode', next, { shouldDirty: true, shouldValidate: formState.isSubmitted })

  const submit = form.handleSubmit((values) => {
    if (isBusy) return
    cancelOrder.mutate(
      {
        salesOrderId: order.id,
        request: {
          version: order.version,
          reasonCode: values.reasonCode as CancelReason,
          memo: values.memo.trim() || undefined,
        },
      },
      {
        // 상세에 머물러 CANCELED 상태로 다시 그린다 (Query 훅이 상세 · 목록을 다시 받음)
        onSuccess: (summary) => {
          toast.success(`${summary.orderNumber} 취소 완료, ${summary.status}`)
          onClose()
        },
        onError: (error) => {
          if (!isApiError(error)) {
            toast.error('발주 요청을 취소하지 못했습니다.')
            return
          }
          // 400 기타 + 메모 없음: 메모 칸에 표시하고 모달 유지
          if (error.code === SALES_ORDER_ERROR_CODE.MEMO_REQUIRED) {
            setError('memo', { message: error.message }, { shouldFocus: true })
            return
          }
          // 409(이미 승인됨 · 다른 사람이 먼저 변경)는 Query 훅이 상세를 다시 받는다
          toast.error(error.message)
          onClose()
        },
      },
    )
  })

  return {
    orderNumber: order.orderNumber,

    // 사유
    reasonCode: reasonCode ?? '',
    reasonOptions: [
      { value: '' as const, label: '사유 선택' },
      ...reasons.map((reason) => ({ value: reason, label: SALES_ORDER_REASON_LABEL[reason] })),
    ],
    reasonError: formState.errors.reasonCode?.message,
    changeReason,

    // 메모
    memoField: register('memo'),
    memoError: formState.errors.memo?.message,
    isMemoRequired,
    memoCounter: `${memo.length}/${SALES_ORDER_MEMO_MAX_LENGTH}`,
    memoMaxLength: SALES_ORDER_MEMO_MAX_LENGTH,

    help: isBranch
      ? 'REQUESTED 상태에서만 취소할 수 있습니다. 지점 직원은 본인이 작성한 요청만 취소할 수 있습니다.'
      : 'REQUESTED 상태에서만 취소할 수 있습니다. 승인(출고)된 요청은 취소할 수 없습니다.',

    isBusy,
    submit,
    requestClose: () => {
      if (!isBusy) onClose()
    },
  }
}
