// 서버 응답, 요청
// TODO(지석): 스웨거 확인 후 수정 (M1~M6 U2 필드명, 검색 파라미터)

import type { TenancyType, UserDto, UserStatus } from '@/shared/auth/types.ts'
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

// 사용자 관리 화면용. 서버 null은 Repository에서 정리 (position · 날짜는 '')
// TODO(지석): 사용자 관리 명세 반영 때 소속을 warehouseId로 바꾼다
export type User = {
  id: number
  employeeNo: string
  name: string
  position: string
  role: Role
  tenancy: { type: TenancyType; id: string; name: string }
  status: UserStatus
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
