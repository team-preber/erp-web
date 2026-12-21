// src/features/stocks/model/fieldOutboundForm.schema.ts (새 파일 전체)
import { z } from 'zod'
import {
  FIELD_OUTBOUND_MEMO_MAX_LENGTH,
  FIELD_OUTBOUND_REASON,
} from '@/features/stocks/model/fieldOutbound.constants'

// 현장 출고 폼: 사유 · 메모만. 출고 품목은 스캔으로 쌓여서 폼 밖(ViewModel 상태)에 둔다
export const fieldOutboundFormSchema = z
  .object({
    reason: z.enum(FIELD_OUTBOUND_REASON),
    memo: z
      .string()
      .max(
        FIELD_OUTBOUND_MEMO_MAX_LENGTH,
        `메모는 ${FIELD_OUTBOUND_MEMO_MAX_LENGTH}자 이내로 입력하세요.`,
      ),
  })
  // 사유가 기타이면 메모 필수 (서버 FIELD_OUTBOUND_MEMO_REQUIRED와 같은 규칙)
  .refine((values) => values.reason !== FIELD_OUTBOUND_REASON.OTHER || values.memo.trim() !== '', {
    path: ['memo'],
    error: '사유가 기타이면 메모를 입력하세요.',
  })

export type FieldOutboundFormValues = z.input<typeof fieldOutboundFormSchema>

// 사유 기본값은 수리 (디자인 결정)
export const FIELD_OUTBOUND_FORM_DEFAULT_VALUES: FieldOutboundFormValues = {
  reason: FIELD_OUTBOUND_REASON.REPAIR,
  memo: '',
}
