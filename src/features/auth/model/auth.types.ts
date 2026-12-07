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
