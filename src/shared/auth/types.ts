import type { Role } from '@/shared/auth/permissions.ts'

export const USER_STATUS = {
  ACTIVE: 'ACTIVE',
  PENDING: 'PENDING',
  SUSPENDED: 'SUSPENDED',
} as const

export type UserStatus = (typeof USER_STATUS)[keyof typeof USER_STATUS]

export const TENANCY_TYPE = {
  HQ: 'HQ',
  BRANCH: 'BRANCH',
} as const

export type TenancyType = (typeof TENANCY_TYPE)[keyof typeof TENANCY_TYPE]

// TODO(지석): 스웨거 확인 후 수정 (JSON 필드명 · A1 응답에 user가 오는지)
export type UserDto = {
  id: number
  employeeNo: string
  name: string
  position: string | null
  role: Role
  tenancyType: TenancyType
  tenancyId: string
  tenancyName: string
  status: UserStatus
  passwordChangeRequired: boolean
}

export type AuthResponseDto = {
  accessToken: string
  user: UserDto
}

export type AuthUser = {
  id: number
  employeeNo: string
  name: string
  // 서버 null을 여기서 정리 (화면은 빈 문자열이면 숨김)
  position: string
  role: Role
  tenancy: { type: TenancyType; id: string; name: string }
  status: UserStatus
  // TODO(지석): AU-02 강제 이동 기준이 pwdChangeRequired인지 PENDING인지 백엔드 확인
  shouldChangePassword: boolean
}

/** 서버 UserDto를 화면용 AuthUser로 변환한다 */
export function toAuthUser(dto: UserDto): AuthUser {
  return {
    id: dto.id,
    employeeNo: dto.employeeNo,
    name: dto.name,
    position: dto.position ?? '',
    role: dto.role,
    tenancy: { type: dto.tenancyType, id: dto.tenancyId, name: dto.tenancyName },
    status: dto.status,
    shouldChangePassword: dto.passwordChangeRequired,
  }
}
