import type { AuthUser, TenancyType, UserStatus } from '@/shared/auth/types'
import type { Affiliation, Role } from '@/shared/auth/permissions'

// AU-01 로그인 요청
export type LoginRequest = {
  employeeNumber: string
  password: string
  // TODO(지석): 소속 필드는 백엔드가 추가하기로 함 (결정 A). 노션 명세 갱신 후 필드명 · 값 확인
  affiliation: Affiliation
}

export type ChangePasswordRequest = {
  currentPassword: string
  newPassword: string
}

// 비밀번호 규칙 체크리스트 한 줄. idle = 아직 입력 전
export type PasswordRuleStatus = 'idle' | 'met' | 'unmet'
export type PasswordRuleItem = {
  id: string
  label: string
  status: PasswordRuleStatus
}

// US-01 내 정보 응답 (MyInfoResponse)
export type MyProfileDto = {
  id: number
  employeeNumber: string
  name: string
  position: string | null
  role: Role
  tenancyType: TenancyType
  warehouseId: number | null
  warehouseName: string
  status: UserStatus
  createdAt: string
  passwordChangedAt: string | null
  lastLoginAt: string | null
}

// 마이페이지에 보여 줄 내 정보. 서버 null은 ''로 정리
export type MyProfile = Omit<AuthUser, 'shouldChangePassword'> & {
  position: string
  status: UserStatus
  createdAt: string
  passwordChangedAt: string
  lastLoginAt: string
}
