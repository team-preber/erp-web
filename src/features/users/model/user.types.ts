// 서버 응답, 요청
// TODO(지석): 스웨거 확인 후 수정 (M1~M6 U2 필드명, 검색 파라미터)

import type { AuthUser, TenancyType, UserDto, UserStatus } from '@/shared/auth/types.ts'
import type { Role } from '@/shared/auth/permissions.ts'

export type AdminUserDto = UserDto & {
  createdAt: string
  updatedAt: string
  lastLoginAt: string | null
  passwordChangedAt: string | null
}

export type BranchDto = {
  id: string
  name: string
}

// 등록 초기화 응답의 임시 비밀번호는 이 응답에서 한 번만 받을 수 있다
export type CreateUserResponseDto = {
  user: AdminUserDto
  temporaryPassword: string
}

export type ResetPasswordResponseDto = {
  temporaryPassword: string
}

export type UserListRequest = {
  keyword?: string
  role?: Role
  tenancyId?: string
  status?: UserStatus
  sort: string
  page: number
  size: number
}

export type UpdateUserRequest = {
  name: string
  role: Role
  tenancyType: TenancyType
  tenancyId: string
  position: string | null
}

// 사번은 등록 후 바꿀 수 없어서 등록 요청에만 있다
export type CreateUserRequest = UpdateUserRequest & {
  employeeNo: string
}

// 로그인 사용자(AuthUser)와 같은 기본 정보 + 관리용 날짜. 날짜 null은 ''
export type User = AuthUser & {
  createdAt: string
  updatedAt: string
  lastLoginAt: string
  passwordChangedAt: string
}

export type UserPage = {
  users: User[]
  page: number
  totalElements: number
  totalPages: number
  hasNext: boolean
}

export type Branch = {
  id: string
  name: string
}

export type CreatedUser = {
  user: User
  temporaryPassword: string
}
