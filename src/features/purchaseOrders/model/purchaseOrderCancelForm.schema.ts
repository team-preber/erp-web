import { z } from 'zod'
import { PURCHASE_ORDER_MEMO_MAX_LENGTH } from '@/features/purchaseOrders/model/purchaseOrder.constants'

// 취소 사유 (1~500자)
export const purchaseOrderCancelFormSchema = z.object({
  cancelReason: z
    .string()
    .trim()
    .min(1, '취소 사유를 입력하세요.')
    .max(
      PURCHASE_ORDER_MEMO_MAX_LENGTH,
      `취소 사유는 ${PURCHASE_ORDER_MEMO_MAX_LENGTH}자 이내로 입력하세요.`,
    ),
})

export type PurchaseOrderCancelFormValues = z.input<typeof purchaseOrderCancelFormSchema>

export const PURCHASE_ORDER_CANCEL_FORM_DEFAULT_VALUES: PurchaseOrderCancelFormValues = {
  cancelReason: '',
}
