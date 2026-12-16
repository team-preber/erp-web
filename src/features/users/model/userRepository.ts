import type {
  CreatedUser,
  CreateUserRequest,
  CreateUserResponseDto,
  ResetPasswordResponseDto,
  UpdateUserRequest,
  User,
  UserDetail,
  UserDetailDto,
  UserListRequest,
  UserPage,
  UserStatusResponseDto,
  UserSummaryDto,
} from '@/features/users/model/user.types.ts'
import { client } from '@/shared/api/client.ts'
import type { ApiResponse, PageResponse } from '@/shared/api/types.ts'
import { unwrap } from '@/shared/api/unwrap.ts'
import {
  type LoginHistory,
  type LoginHistoryDto,
  toLoginHistory,
} from '@/shared/auth/loginHistory.ts'

function toUser(dto: UserSummaryDto): User {
  return {
    id: dto.id,
    employeeNo: dto.employeeNumber,
    name: dto.name,
    position: dto.position ?? '',
    role: dto.role,
    tenancy: { type: dto.tenancyType, warehouseId: dto.warehouseId, name: dto.warehouseName },
    status: dto.status,
    createdAt: dto.createdAt,
  }
}

function toUserDetail(dto: UserDetailDto): UserDetail {
  return {
    ...toUser(dto),
    updatedAt: dto.updatedAt,
    lastLoginAt: dto.lastLoginAt ?? '',
    passwordChangedAt: dto.passwordChangedAt ?? '',
  }
}

// US-03
async function getList(request: UserListRequest, signal?: AbortSignal): Promise<UserPage> {
  const response = await client.get<ApiResponse<PageResponse<UserSummaryDto>>>('/admin/users', {
    params: request,
    signal,
  })
  const data = unwrap(response)
  return {
    hasNext: data.hasNext,
    page: data.page,
    totalElements: data.totalElements,
    totalPages: data.totalPages,
    users: data.content.map(toUser),
  }
}

// US-05
async function getOne(userId: number, signal?: AbortSignal): Promise<UserDetail> {
  const response = await client.get<ApiResponse<UserDetailDto>>(`/admin/users/${userId}`, {
    signal,
  })
  return toUserDetail(unwrap(response))
}

// US-04. 임시 비밀번호가 사용자 필드와 같은 층으로 와서 떼어 낸다
async function create(request: CreateUserRequest): Promise<CreatedUser> {
  const response = await client.post<ApiResponse<CreateUserResponseDto>>('/admin/users', request)
  const { temporaryPassword, ...userDto } = unwrap(response)
  return { user: toUser(userDto), temporaryPassword }
}

// US-07
async function update(userId: number, request: UpdateUserRequest): Promise<UserDetail> {
  const response = await client.patch<ApiResponse<UserDetailDto>>(`/admin/users/${userId}`, request)
  return toUserDetail(unwrap(response))
}

// US-08 비활성화 · US-09 활성화. 응답은 { id, status }뿐이라 화면은 다시 조회한다
async function changeStatus(userId: number, isActive: boolean): Promise<void> {
  const action = isActive ? 'activate' : 'deactivate'
  await client.post<ApiResponse<UserStatusResponseDto>>(`/admin/users/${userId}/${action}`)
}

// US-10 임시 비밀번호
async function resetPassword(userId: number): Promise<string> {
  const response = await client.post<ApiResponse<ResetPasswordResponseDto>>(
    `/admin/users/${userId}/reset-password`,
  )
  return unwrap(response).temporaryPassword
}

// US-06 사용자 최근 로그인 기록. 페이지가 아니라 배열로 온다
async function getLoginHistories(
  userId: number,
  size: number,
  signal?: AbortSignal,
): Promise<LoginHistory[]> {
  const response = await client.get<ApiResponse<LoginHistoryDto[]>>(
    `/admin/users/${userId}/login-histories`,
    { params: { size }, signal },
  )
  return unwrap(response).map(toLoginHistory)
}

export const userRepository = {
  getList,
  getOne,
  create,
  update,
  changeStatus,
  resetPassword,
  getLoginHistories,
}
