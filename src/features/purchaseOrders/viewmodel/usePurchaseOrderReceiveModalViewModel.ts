import { zodResolver } from '@hookform/resolvers/zod'
import dayjs from 'dayjs'
import { useForm, useWatch } from 'react-hook-form'
import {
  isPurchaseOrderProcessing,
  PURCHASE_ORDER_MEMO_MAX_LENGTH,
} from '@/features/purchaseOrders/model/purchaseOrder.constants'
import type { PurchaseOrderDetail } from '@/features/purchaseOrders/model/purchaseOrder.types'
import {
  purchaseOrderReceiveFormSchema,
  type PurchaseOrderReceiveFormValues,
} from '@/features/purchaseOrders/model/purchaseOrderReceiveForm.schema'
import { useReceivePurchaseOrder } from '@/features/purchaseOrders/model/purchaseOrderQueries'
import { isApiError } from '@/shared/api/apiError'
import { formatNumber } from '@/shared/lib/format/number'
import { toast } from '@/shared/ui'

export type PurchaseOrderReceiveRow = {
  key: number
  itemName: string
  unit: string
  quantityText: string
  stockText: string
  afterText: string
}

type UsePurchaseOrderReceiveModalViewModelParams = {
  order: PurchaseOrderDetail
  onClose: () => void
}

const DATE_FORMAT = 'YYYY-MM-DD'
const SUBMIT_ERROR_FALLBACK = '입고를 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'

export function usePurchaseOrderReceiveModalViewModel({
  order,
  onClose,
}: UsePurchaseOrderReceiveModalViewModelParams) {
  // 1. 훅
  const today = dayjs().format(DATE_FORMAT)
  // 입고 일자는 확정일부터 오늘까지
  const minDate = order.confirmedAt ? dayjs(order.confirmedAt).format(DATE_FORMAT) : today
  const receiveOrder = useReceivePurchaseOrder()
  const form = useForm<PurchaseOrderReceiveFormValues>({
    resolver: zodResolver(purchaseOrderReceiveFormSchema),
    defaultValues: { receiptDate: today, receiptMemo: '' },
  })
  const { control, formState, setError, register } = form
  const memo = useWatch({ control, name: 'receiptMemo' }) ?? ''

  // 2. 계산값
  const isBusy = receiveOrder.isPending
  const totalQuantity = order.lines.reduce((sum, line) => sum + line.quantity, 0)
  const units = new Set(order.lines.map((line) => line.unit))

  // 3. 동작
  const submit = form.handleSubmit((values) => {
    if (isBusy) return
    if (values.receiptDate < minDate || values.receiptDate > today) {
      setError(
        'receiptDate',
        { message: `입고 일자는 확정일(${minDate})부터 오늘까지 선택할 수 있습니다.` },
        { shouldFocus: true },
      )
      return
    }
    receiveOrder.mutate(
      {
        purchaseOrderId: order.id,
        request: {
          receiptDate: values.receiptDate,
          receiptMemo: values.receiptMemo.trim() || null,
        },
      },
      {
        // 응답 코드(202, 200)가 아니라 상태로 판단한다. 처리 중이면 접수만 알리고, 완료는 상세가 알린다
        onSuccess: (received) => {
          toast.success(
            isPurchaseOrderProcessing(received.status)
              ? `${received.orderNumber} 입고 요청을 접수했습니다`
              : `${received.orderNumber} 입고 완료`,
          )
          onClose()
        },
        onError: (error) => {
          if (!isApiError(error)) {
            toast.error(SUBMIT_ERROR_FALLBACK)
            return
          }
          if (error.code === 'RECEIPT_DATE_OUT_OF_RANGE') {
            setError('receiptDate', { message: error.message }, { shouldFocus: true })
            return
          }
          // 결과를 알 수 없으면 같은 내용으로 다시 시도 (이미 입고됐으면 서버가 현재 상세를 준다)
          toast.error(
            error.status === 0 || error.status >= 500
              ? `${error.message || SUBMIT_ERROR_FALLBACK} 같은 내용으로 다시 시도해 주세요.`
              : error.message,
          )
          if (error.status === 409 || error.status === 404) onClose()
        },
      },
    )
  })

  return {
    orderNumber: order.orderNumber,
    minDate,
    maxDate: today,
    receiptDateField: register('receiptDate'),
    receiptDateError: formState.errors.receiptDate?.message,
    receiptMemoField: register('receiptMemo'),
    receiptMemoError: formState.errors.receiptMemo?.message,
    memoCounter: `${memo.length}/${PURCHASE_ORDER_MEMO_MAX_LENGTH}`,
    memoMaxLength: PURCHASE_ORDER_MEMO_MAX_LENGTH,

    // 입고 품목 (발주 수량 그대로, 입고 후 예상 수량 = 현재고 + 발주 수량)
    rows: order.lines.map((line): PurchaseOrderReceiveRow => ({
      key: line.lineNumber,
      itemName: line.itemName,
      unit: line.unit,
      quantityText: formatNumber(line.quantity),
      stockText: line.currentQuantity === null ? '조회 실패' : formatNumber(line.currentQuantity),
      afterText:
        line.currentQuantity === null ? '—' : formatNumber(line.currentQuantity + line.quantity),
    })),
    totalQuantityText: units.size > 1 ? '— (단위 혼합)' : formatNumber(totalQuantity),

    isBusy,
    submit,
    requestClose: () => {
      if (!isBusy) onClose()
    },
  }
}
