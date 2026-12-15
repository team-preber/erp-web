import type { Role } from '@/shared/auth/permissions'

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

// 서버 인증 오류 코드 중 shared(인터셉터)가 알아야 하는 것
export const AUTH_ERROR_CODE = {
  // 비밀번호 변경이 필요한 토큰으로 허용되지 않은 API를 호출함 (403)
  PASSWORD_CHANGE_REQUIRED: 'AUTH-PASSWORD_CHANGE_REQUIRED',
} as const

// TODO(지석): 사용자 관리 명세 반영(별도 브랜치) 후 삭제. 지금은 users 도메인과 목만 쓰는 옛 모양이다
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

/** AU-01 · AU-02 · AU-04 응답의 user */
export type AuthUserDto = {
  id: number
  employeeNumber: string
  name: string
  role: Role
  tenancyType: TenancyType
  // 지점 창고 ID. 본사는 null
  warehouseId: number | null
  // 소속 표시명 (본사 또는 지점 창고명)
  warehouseName: string
}

export type AuthResponseDto = {
  accessToken: string
  tokenType: string
  expiresIn: number
  passwordChangeRequired: boolean
  user: AuthUserDto
}

export type AuthSession = {
  accessToken: string
  user: AuthUser
}

/** 로그인한 사용자. 서버 필드명과 상관없이 화면이 쓰는 이름으로 둔다 */
export type AuthUser = {
  id: number
  employeeNo: string
  name: string
  role: Role
  tenancy: { type: TenancyType; warehouseId: number | null; name: string }
  shouldChangePassword: boolean
}

/** LoginResponse를 화면용 세션으로 변환한다 */
export function toAuthSession(dto: AuthResponseDto): AuthSession {
  const { user } = dto
  return {
    accessToken: dto.accessToken,
    user: {
      id: user.id,
      employeeNo: user.employeeNumber,
      name: user.name,
      role: user.role,
      tenancy: { type: user.tenancyType, warehouseId: user.warehouseId, name: user.warehouseName },
      // 비밀번호 변경 필요 여부는 user 밖에 있다
      shouldChangePassword: dto.passwordChangeRequired,
    },
  }
}
