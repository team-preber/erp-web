import { z } from 'zod'
import {
  CANCEL_REASON,
  SALES_ORDER_MEMO_MAX_LENGTH,
} from '@/features/salesOrders/model/salesOrder.constants'

// 취소 사유 필수, 메모 500자 이내, 사유가 기타(OTHER)면 메모 필수 (API SO-07)
export const salesOrderCancelFormSchema = z
  .object({
    reasonCode: z
      .union([z.enum(CANCEL_REASON), z.literal('')])
      .refine((reasonCode) => reasonCode !== '', { error: '취소 사유를 선택하세요.' }),
    memo: z
      .string()
      .max(
        SALES_ORDER_MEMO_MAX_LENGTH,
        `메모는 ${SALES_ORDER_MEMO_MAX_LENGTH}자 이내로 입력하세요.`,
      ),
  })
  .refine((values) => values.reasonCode !== CANCEL_REASON.OTHER || values.memo.trim() !== '', {
    error: '사유가 기타이면 메모를 입력하세요.',
    path: ['memo'],
  })

export type SalesOrderCancelFormValues = z.input<typeof salesOrderCancelFormSchema>

export const SALES_ORDER_CANCEL_FORM_DEFAULT_VALUES: SalesOrderCancelFormValues = {
  reasonCode: '',
  memo: '',
}
