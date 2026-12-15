import type {
  AdminUserDto,
  Branch,
  BranchDto,
  CreatedUser,
  CreateUserRequest,
  CreateUserResponseDto,
  ResetPasswordResponseDto,
  UpdateUserRequest,
  User,
  UserListRequest,
  UserPage,
} from '@/features/users/model/user.types.ts'
import { client } from '@/shared/api/client.ts'
import type { ApiResponse, PageResponse } from '@/shared/api/types.ts'
import { unwrap } from '@/shared/api/unwrap.ts'

function toUser(dto: AdminUserDto): User {
  return {
    id: dto.id,
    employeeNo: dto.employeeNo,
    name: dto.name,
    position: dto.position ?? '',
    role: dto.role,
    tenancy: { type: dto.tenancyType, id: dto.tenancyId, name: dto.tenancyName },
    status: dto.status,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    lastLoginAt: dto.lastLoginAt ?? '',
    passwordChangedAt: dto.passwordChangedAt ?? '',
  }
}

// M1
async function getList(request: UserListRequest, signal?: AbortSignal): Promise<UserPage> {
  const response = await client.get<ApiResponse<PageResponse<AdminUserDto>>>('/admin/users', {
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

// M3
async function getOne(userId: number, signal?: AbortSignal): Promise<User> {
  const response = await client.get<ApiResponse<AdminUserDto>>(`/admin/users/${userId}`, {
    signal,
  })
  return toUser(unwrap(response))
}

// M2
async function create(request: CreateUserRequest): Promise<CreatedUser> {
  const response = await client.post<ApiResponse<CreateUserResponseDto>>('/admin/users', request)
  const data = unwrap(response)
  return { user: toUser(data.user), temporaryPassword: data.temporaryPassword }
}

// M4
async function update(userId: number, request: UpdateUserRequest): Promise<User> {
  const response = await client.patch<ApiResponse<AdminUserDto>>(`/admin/users/${userId}`, request)
  return toUser(unwrap(response))
}

// M5 활성화 비활성화
async function changeStatus(userId: number, isActive: boolean): Promise<User> {
  const action = isActive ? 'active' : 'suspend'
  const response = await client.post<ApiResponse<AdminUserDto>>(`/admin/users/${userId}/${action}`)
  return toUser(unwrap(response))
}

// M6 임시 비밀번호
async function resetPassword(userId: number): Promise<string> {
  const response = await client.post<ApiResponse<ResetPasswordResponseDto>>(
    `/admin/users/${userId}/reset-password`,
  )
  return unwrap(response).temporaryPassword
}

// U2
async function getBranches(): Promise<Branch[]> {
  const response = await client.get<ApiResponse<BranchDto[]>>('/branches')
  return unwrap(response).map((dto) => ({ id: dto.id, name: dto.name }))
}

export const userRepository = {
  getList,
  getOne,
  create,
  update,
  changeStatus,
  resetPassword,
  getBranches,
}
