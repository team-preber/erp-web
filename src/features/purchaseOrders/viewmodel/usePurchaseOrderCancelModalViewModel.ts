import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { PURCHASE_ORDER_MEMO_MAX_LENGTH } from '@/features/purchaseOrders/model/purchaseOrder.constants'
import type { PurchaseOrderDetail } from '@/features/purchaseOrders/model/purchaseOrder.types'
import {
  PURCHASE_ORDER_CANCEL_FORM_DEFAULT_VALUES,
  purchaseOrderCancelFormSchema,
  type PurchaseOrderCancelFormValues,
} from '@/features/purchaseOrders/model/purchaseOrderCancelForm.schema'
import { useCancelPurchaseOrder } from '@/features/purchaseOrders/model/purchaseOrderQueries'
import { isApiError } from '@/shared/api/apiError'
import { toast } from '@/shared/ui'

type UsePurchaseOrderCancelModalViewModelParams = {
  order: PurchaseOrderDetail
  onClose: () => void
}

export function usePurchaseOrderCancelModalViewModel({
  order,
  onClose,
}: UsePurchaseOrderCancelModalViewModelParams) {
  // 1. 훅
  const cancelOrder = useCancelPurchaseOrder()
  const form = useForm<PurchaseOrderCancelFormValues>({
    resolver: zodResolver(purchaseOrderCancelFormSchema),
    defaultValues: PURCHASE_ORDER_CANCEL_FORM_DEFAULT_VALUES,
  })
  const { control, formState, setError, register } = form
  const reason = useWatch({ control, name: 'cancelReason' }) ?? ''

  // 2. 계산값
  const isBusy = cancelOrder.isPending

  // 3. 동작
  // 취소 후에는 상세에 머물러 다시 조회 (캐시 무효화)
  const submit = form.handleSubmit((values) => {
    if (isBusy) return
    cancelOrder.mutate(
      { purchaseOrderId: order.id, request: { cancelReason: values.cancelReason } },
      {
        onSuccess: (summary) => {
          toast.success(`${summary.orderNumber} 취소 완료, ${summary.status}`)
          onClose()
        },
        onError: (error) => {
          if (!isApiError(error)) {
            toast.error('구매 주문을 취소하지 못했습니다.')
            return
          }
          const reasonError = error.fieldErrors.find(({ field }) => field === 'cancelReason')
          if (reasonError) {
            setError('cancelReason', { message: reasonError.message }, { shouldFocus: true })
            return
          }
          toast.error(error.message)
          onClose()
        },
      },
    )
  })

  return {
    orderNumber: order.orderNumber,
    reasonField: register('cancelReason'),
    reasonError: formState.errors.cancelReason?.message,
    reasonCounter: `${reason.length}/${PURCHASE_ORDER_MEMO_MAX_LENGTH}`,
    reasonMaxLength: PURCHASE_ORDER_MEMO_MAX_LENGTH,
    isBusy,
    submit,
    requestClose: () => {
      if (!isBusy) onClose()
    },
  }
}
