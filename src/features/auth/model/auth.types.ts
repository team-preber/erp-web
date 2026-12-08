import type { AuthUser } from '@/shared/auth/types'
import type { Affiliation } from '@/shared/auth/permissions'

// TODO(지석): 스웨거 확인 후 수정
export type LoginRequest = {
  affiliation: Affiliation
  employeeNo: string
  password: string
}

export type ChangePasswordRequest = {
  currentPassword: string
  newPassword: string
}

// 로그인 결과. Repository가 AuthResponseDto를 변환해서 돌려준다
export type Session = {
  accessToken: string
  user: AuthUser
}

// 비밀번호 규칙 체크리스트 한 줄. idle = 아직 입력 전
export type PasswordRuleStatus = 'idle' | 'met' | 'unmet'
export type PasswordRuleItem = {
  id: string
  label: string
  status: PasswordRuleStatus
}
