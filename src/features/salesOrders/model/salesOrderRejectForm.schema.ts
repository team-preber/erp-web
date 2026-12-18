import { z } from 'zod'
import {
  REJECT_REASON,
  SALES_ORDER_MEMO_MAX_LENGTH,
} from '@/features/salesOrders/model/salesOrder.constants'

// 거절: 사유 필수, 메모는 500자까지 (기타면 필수)
export const salesOrderRejectFormSchema = z
  .object({
    reasonCode: z.union([z.literal(''), z.enum(REJECT_REASON)]),
    memo: z
      .string()
      .max(
        SALES_ORDER_MEMO_MAX_LENGTH,
        `메모는 ${SALES_ORDER_MEMO_MAX_LENGTH}자 이내로 입력하세요.`,
      ),
  })
  .refine((values) => values.reasonCode !== '', {
    path: ['reasonCode'],
    error: '사유를 선택하세요.',
  })
  .refine((values) => values.reasonCode !== REJECT_REASON.OTHER || values.memo.trim() !== '', {
    path: ['memo'],
    error: '사유가 기타이면 메모가 필수입니다.',
  })

export type SalesOrderRejectFormValues = z.input<typeof salesOrderRejectFormSchema>
