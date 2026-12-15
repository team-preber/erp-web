import { z } from 'zod'
import type { LoginRequest } from '@/features/auth/model/auth.types'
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

/** 폼 값 → AU-01 요청. 서버 필드명은 이 함수와 LoginRequest 타입에만 쓴다 */
export function toLoginRequest(values: LoginFormValues): LoginRequest {
  return {
    // 사번은 영문 대문자 · 숫자로 저장되므로 소문자로 입력해도 맞춰 보낸다
    employeeNumber: values.employeeNo.toUpperCase(),
    password: values.password,
    // TODO(지석): 명세 갱신 후 필드명 확인 (결정 A)
    affiliation: values.affiliation,
  }
}
