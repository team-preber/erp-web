import { z } from 'zod'
import {
  PURCHASE_ORDER_LINE_MAX,
  PURCHASE_ORDER_MEMO_MAX_LENGTH,
} from '@/features/purchaseOrders/model/purchaseOrder.constants'

// 주문 품목 한 라인. 부품 정보는 부품 선택 모달에서 고른 값을 화면 표시용으로 함께 들고 있는다
// 수량,단가는 빈칸 그대로 두고 숫자만 받는다
const lineSchema = z.object({
  itemId: z.number(),
  sku: z.string(),
  name: z.string(),
  unit: z.string(),
  currentQuantity: z.number(),
  safetyQuantity: z.number(),
  quantity: z
    .string()
    .min(1, '수량을 입력하세요.')
    .refine((value) => /^\d+$/.test(value) && Number(value) >= 1, {
      error: '수량은 1 이상 정수로 입력하세요.',
    }),
  unitPrice: z
    .string()
    .min(1, '단가를 입력하세요.')
    .refine((value) => /^\d+$/.test(value), {
      error: '단가는 0 이상 정수로 입력하세요.',
    }),
})

// 구매 주문 등록 폼
// 도착 희망일 범위(오늘~1년)는 날짜가 매일 달라 뷰모델에서 검사
export const purchaseOrderCreateFormSchema = z.object({
  warehouseId: z.string().min(1, '납품 창고를 선택하세요.'),
  vendorId: z.string().min(1, '공급사를 선택하세요.'),
  expectedArrivalDate: z.string().min(1, '도착 희망일을 선택하세요.'),
  memo: z
    .string()
    .max(
      PURCHASE_ORDER_MEMO_MAX_LENGTH,
      `메모는 ${PURCHASE_ORDER_MEMO_MAX_LENGTH}자 이내로 입력하세요.`,
    ),
  lines: z
    .array(lineSchema)
    .min(1, '주문할 부품을 1개 이상 추가하세요.')
    .max(PURCHASE_ORDER_LINE_MAX, `품목은 ${PURCHASE_ORDER_LINE_MAX}개까지 추가할 수 있습니다.`),
})

export type PurchaseOrderCreateFormValues = z.input<typeof purchaseOrderCreateFormSchema>
export type PurchaseOrderCreateLine = PurchaseOrderCreateFormValues['lines'][number]

export const PURCHASE_ORDER_CREATE_FORM_DEFAULT_VALUES: PurchaseOrderCreateFormValues = {
  warehouseId: '',
  vendorId: '',
  expectedArrivalDate: '',
  memo: '',
  lines: [],
}
