import { z } from 'zod'

// 화면의 실시간 체크리스트와 Zod 검증이 같은 규칙을 쓴다
export const PASSWORD_RULES = [
  { id: 'length', label: '8자 이상', test: (value: string) => value.length >= 8 },
  { id: 'letter', label: '영문 포함', test: (value: string) => /[A-Za-z]/.test(value) },
  { id: 'digit', label: '숫자 포함', test: (value: string) => /\d/.test(value) },
] as const

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, '현재 비밀번호를 입력하세요'),
    newPassword: z.string().refine((value) => PASSWORD_RULES.every((rule) => rule.test(value)), {
      error: '비밀번호 규칙을 모두 만족해야 합니다',
    }),
    newPasswordConfirm: z.string().min(1, '새 비밀번호를 한 번 더 입력하세요'),
  })
  .refine((values) => values.newPassword === values.newPasswordConfirm, {
    error: '비밀번호가 일치하지 않습니다',
    path: ['newPasswordConfirm'],
  })

export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>

export const CHANGE_PASSWORD_FORM_DEFAULT_VALUES: ChangePasswordFormValues = {
  currentPassword: '',
  newPassword: '',
  newPasswordConfirm: '',
}
