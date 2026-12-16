import type { TenancyType, UserStatus } from '@/shared/auth/types.ts'
import type { Role } from '@/shared/auth/permissions.ts'

// ── 서버 응답 ──

// US-03 목록 행 · US-04 등록 응답의 사용자 부분
export type UserSummaryDto = {
  id: number
  employeeNumber: string
  name: string
  position: string | null
  role: Role
  tenancyType: TenancyType
  // 지점 창고 ID. 본사는 null
  warehouseId: number | null
  // 소속 표시명 (본사 또는 지점 창고명)
  warehouseName: string
  status: UserStatus
  createdAt: string
}

// US-05 상세 · US-07 수정 응답
export type UserDetailDto = UserSummaryDto & {
  updatedAt: string
  passwordChangedAt: string | null
  lastLoginAt: string | null
}

// US-04 등록 응답. 임시 비밀번호는 사용자 필드와 같은 층에 있고, 이 응답에서 한 번만 받을 수 있다
export type CreateUserResponseDto = UserSummaryDto & {
  temporaryPassword: string
}

// US-08 · US-09 비활성화 · 활성화 응답
export type UserStatusResponseDto = {
  id: number
  status: UserStatus
}

// US-10 비밀번호 초기화 응답
export type ResetPasswordResponseDto = UserStatusResponseDto & {
  temporaryPassword: string
}

// ── 서버 요청 ──

// US-03. 소속 필터는 본사 = tenancyType=HQ, 특정 지점 = warehouseId. page는 0부터
export type UserListRequest = {
  keyword?: string
  role?: Role
  tenancyType?: TenancyType
  warehouseId?: number
  status?: UserStatus
  sort: string
  page: number
  size: number
}

// US-04. 소속 구분(tenancyType)은 서버가 role로 정한다. 본사 역할이면 warehouseId를 보내지 않는다
export type CreateUserRequest = {
  employeeNumber: string
  name: string
  role: Role
  warehouseId?: number
  position?: string
}

// US-07. 보낸 필드만 바뀐다. position '' = 직급 지우기. 사번은 바꿀 수 없다
export type UpdateUserRequest = {
  name?: string
  role?: Role
  warehouseId?: number
  position?: string
}

// ── 화면용. 서버 null은 Repository에서 정리 (position · 날짜는 '') ──

export type UserTenancy = {
  type: TenancyType
  warehouseId: number | null
  name: string
}

// 목록 행 · 등록 결과
export type User = {
  id: number
  employeeNo: string
  name: string
  position: string
  role: Role
  tenancy: UserTenancy
  status: UserStatus
  createdAt: string
}

// 상세 · 수정 결과
export type UserDetail = User & {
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

export type CreatedUser = {
  user: User
  temporaryPassword: string
}
