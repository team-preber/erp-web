import { z } from 'zod'
import {
  STOCK_ADJUSTMENT_MEMO_MAX_LENGTH,
  STOCK_ADJUSTMENT_QUANTITY_MAX,
  STOCK_ADJUSTMENT_REASON,
  STOCK_ADJUSTMENT_TYPE,
} from '@/features/stocks/model/stock.constants'

// 수량 검사에 필요한 두 칸. 사유,메모 칸에 오류가 있어도 이 검사는 함께 돌게 한다
const typeAndQuantitySchema = z.object({
  adjustmentType: z.enum(STOCK_ADJUSTMENT_TYPE),
  quantity: z.string(),
})

// 사유,메모 검사에 필요한 두 칸
const reasonAndMemoSchema = z.object({
  reason: z.string(),
  memo: z.string(),
})

// 재고 조정 폼. 부품,창고는 선택한 행에서 정해져 폼 값에 없다
// 수량은 입력 칸 문자열 그대로 두고(빈칸 = 미입력), 숫자만 받는다
export const stockAdjustmentFormSchema = z
  .object({
    adjustmentType: z.enum(STOCK_ADJUSTMENT_TYPE),
    quantity: z
      .string()
      .min(1, '수량을 입력하세요.')
      .refine((value) => Number(value) <= STOCK_ADJUSTMENT_QUANTITY_MAX, {
        error: `수량은 ${STOCK_ADJUSTMENT_QUANTITY_MAX.toLocaleString('ko-KR')} 이하로 입력하세요.`,
      }),
    reason: z
      .union([z.enum(STOCK_ADJUSTMENT_REASON), z.literal('')])
      .refine((value) => value !== '', {
        error: '사유를 선택하세요.',
      }),
    memo: z
      .string()
      .max(
        STOCK_ADJUSTMENT_MEMO_MAX_LENGTH,
        `메모는 ${STOCK_ADJUSTMENT_MEMO_MAX_LENGTH}자 이내로 입력하세요.`,
      ),
  })
  // 증가,감소는 1 이상 (실사 보정은 0 = 재고 소진)
  .refine(
    (values) =>
      values.adjustmentType === STOCK_ADJUSTMENT_TYPE.SET ||
      values.quantity === '' ||
      Number(values.quantity) >= 1,
    {
      path: ['quantity'],
      error: '증가,감소는 1 이상이어야 합니다.',
      when: (payload) => typeAndQuantitySchema.safeParse(payload.value).success,
    },
  )
  // 사유가 기타이면 메모 필수
  .refine(
    (values) => values.reason !== STOCK_ADJUSTMENT_REASON.OTHER || values.memo.trim() !== '',
    {
      path: ['memo'],
      error: '사유가 기타이면 메모를 입력하세요.',
      when: (payload) => reasonAndMemoSchema.safeParse(payload.value).success,
    },
  )

export type StockAdjustmentFormValues = z.input<typeof stockAdjustmentFormSchema>

export const STOCK_ADJUSTMENT_FORM_DEFAULT_VALUES: StockAdjustmentFormValues = {
  adjustmentType: STOCK_ADJUSTMENT_TYPE.INCREASE,
  quantity: '',
  reason: '',
  memo: '',
}
