import { z } from 'zod'
import {
  SALES_ORDER_MAX_LINES,
  SALES_ORDER_MEMO_MAX_LENGTH,
} from '@/features/salesOrders/model/salesOrder.constants'

// 요청 품목 한 라인. 부품 정보(이름 · 재고)는 부품 검색 모달에서 고른 값을 화면 표시용으로 들고 있는다
const lineSchema = z.object({
  itemId: z.number(),
  sku: z.string(),
  name: z.string(),
  unit: z.string(),
  currentQuantity: z.number(),
  safetyQuantity: z.number(),
  // 빈칸을 허용하려고 문자열로 받고 숫자만 통과
  quantity: z
    .string()
    .min(1, '수량을 입력하세요.')
    .refine((value) => /^\d+$/.test(value) && Number(value) >= 1, {
      error: '수량은 1 이상 정수로 입력하세요.',
    }),
  // 체크 = URGENT
  isUrgent: z.boolean(),
})

// 발주 요청 등록 폼 (API SO-04)
// 도착 희망일 범위(내일~60일)는 날짜가 매일 달라서 ViewModel에서 검사
export const salesOrderCreateFormSchema = z.object({
  desiredArrivalDate: z.string().min(1, '도착 희망일을 선택하세요.'),
  requestMemo: z
    .string()
    .max(SALES_ORDER_MEMO_MAX_LENGTH, `메모는 ${SALES_ORDER_MEMO_MAX_LENGTH}자 이내로 입력하세요.`),
  lines: z
    .array(lineSchema)
    .min(1, '요청할 부품을 1개 이상 추가하세요.')
    .max(SALES_ORDER_MAX_LINES, `품목은 ${SALES_ORDER_MAX_LINES}개까지 추가할 수 있습니다.`),
})

export type SalesOrderCreateFormValues = z.input<typeof salesOrderCreateFormSchema>
export type SalesOrderCreateLine = SalesOrderCreateFormValues['lines'][number]

export const SALES_ORDER_CREATE_FORM_DEFAULT_VALUES: SalesOrderCreateFormValues = {
  desiredArrivalDate: '',
  requestMemo: '',
  lines: [],
}
