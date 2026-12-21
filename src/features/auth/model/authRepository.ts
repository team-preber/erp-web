import type {
  ChangePasswordRequest,
  LoginRequest,
  MyProfile,
  MyProfileDto,
} from '@/features/auth/model/auth.types'
import { client } from '@/shared/api/client'
import { unwrap } from '@/shared/api/unwrap'
import { type AuthResponseDto, type AuthSession, toAuthSession } from '@/shared/auth/types'
import type { ApiResponse } from '@/shared/api/types.ts'
import {
  type LoginHistory,
  type LoginHistoryDto,
  toLoginHistory,
} from '@/shared/auth/loginHistory.ts'

function toMyProfile(dto: MyProfileDto): MyProfile {
  return {
    id: dto.id,
    employeeNo: dto.employeeNumber,
    name: dto.name,
    role: dto.role,
    tenancy: { type: dto.tenancyType, warehouseId: dto.warehouseId, name: dto.warehouseName },
    position: dto.position ?? '',
    status: dto.status,
    createdAt: dto.createdAt,
    passwordChangedAt: dto.passwordChangedAt ?? '',
    lastLoginAt: dto.lastLoginAt ?? '',
  }
}

async function login(request: LoginRequest): Promise<AuthSession> {
  const response = await client.post<ApiResponse<AuthResponseDto>>('/auth/login', request)
  return toAuthSession(unwrap(response))
}

// 서버가 refresh token을 폐기하고 쿠키를 지운다
async function logout(): Promise<void> {
  await client.post('/auth/logout')
}

// 서버가 이 사용자의 refresh 계열을 모두 폐기하고 새 세션(LoginResponse)과 새 refresh 쿠키를 준다
async function changePassword(request: ChangePasswordRequest): Promise<AuthSession> {
  const response = await client.patch<ApiResponse<AuthResponseDto>>('/auth/password', request)
  return toAuthSession(unwrap(response))
}

async function getMe(signal?: AbortSignal): Promise<MyProfile> {
  const response = await client.get<ApiResponse<MyProfileDto>>('/users/me', { signal })
  return toMyProfile(unwrap(response))
}

// US-02 내 최근 로그인 기록. 페이지가 아니라 배열로 온다
async function getMyLoginHistories(size: number, signal?: AbortSignal): Promise<LoginHistory[]> {
  const response = await client.get<ApiResponse<LoginHistoryDto[]>>('/users/me/login-histories', {
    params: { size },
    signal,
  })
  return unwrap(response).map(toLoginHistory)
}

export const authRepository = { login, logout, changePassword, getMe, getMyLoginHistories }
