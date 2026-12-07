import { z } from 'zod'
import { AFFILIATION } from '@/shared/auth/permissions'

export const loginFormSchema = z.object({
  affiliation: z.enum(AFFILIATION),
  employeeNo: z.string().trim().min(1, '사번을 입력하세요'),
  password: z.string().min(1, '비밀번호를 입력하세요'),
})

export type LoginFormValues = z.infer<typeof loginFormSchema>

// AU-01: 소속 토글 기본값은 본사
export const LOGIN_FORM_DEFAULT_VALUES: LoginFormValues = {
  affiliation: AFFILIATION.HQ,
  employeeNo: '',
  password: '',
}
