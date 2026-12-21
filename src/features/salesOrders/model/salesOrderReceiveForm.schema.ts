import { z } from 'zod'
import { SALES_ORDER_MEMO_MAX_LENGTH } from '@/features/salesOrders/model/salesOrder.constants'

// 도착 확인 폼 (API SO-08). 도착 수량은 승인 수량 전량이라 입력하지 않는다
// 도착 일자 범위(본사 출고일~오늘)는 주문마다 · 날마다 달라서 ViewModel에서 검사
export const salesOrderReceiveFormSchema = z.object({
  arrivalDate: z.string().min(1, '도착 일자를 선택하세요.'),
  arrivalMemo: z
    .string()
    .max(SALES_ORDER_MEMO_MAX_LENGTH, `메모는 ${SALES_ORDER_MEMO_MAX_LENGTH}자 이내로 입력하세요.`),
})

export type SalesOrderReceiveFormValues = z.input<typeof salesOrderReceiveFormSchema>
