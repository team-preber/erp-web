import { z } from 'zod'
import { PURCHASE_ORDER_MEMO_MAX_LENGTH } from '@/features/purchaseOrders/model/purchaseOrder.constants'

// 입고 처리 폼. 입고 수량은 발주 수량 그대로라 폼 값에 없다
// 입고 일자 범위는 확정일~오늘날짜로 제한 -> usePurchaseOrderReceiveModalViewModel.ts
export const purchaseOrderReceiveFormSchema = z.object({
  receiptDate: z.string().min(1, '입고 일자를 선택하세요.'),
  receiptMemo: z
    .string()
    .max(
      PURCHASE_ORDER_MEMO_MAX_LENGTH,
      `메모는 ${PURCHASE_ORDER_MEMO_MAX_LENGTH}자 이내로 입력하세요.`,
    ),
})

export type PurchaseOrderReceiveFormValues = z.input<typeof purchaseOrderReceiveFormSchema>
