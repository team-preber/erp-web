import type {
  ChangePasswordRequest,
  LoginRequest,
  MyProfile,
  MyProfileDto,
  Session,
} from '@/features/auth/model/auth.types'
import { client } from '@/shared/api/client'
import { type AuthResponseDto, toAuthUser } from '@/shared/auth/types'

function toMyProfile(dto: MyProfileDto): MyProfile {
  return {
    ...toAuthUser(dto),
    createdAt: dto.createdAt,
    passwordChangedAt: dto.passwordChangedAt ?? '',
  }
}

async function login(request: LoginRequest): Promise<Session> {
  const { data } = await client.post<AuthResponseDto>('/auth/login', request)
  return { accessToken: data.accessToken, user: toAuthUser(data.user) }
}

// 서버가 refresh token을 폐기하고 쿠키를 지운다
async function logout(): Promise<void> {
  await client.post('/auth/logout')
}

async function changePassword(request: ChangePasswordRequest): Promise<void> {
  await client.patch('/auth/password', request)
}

async function getMe(signal?: AbortSignal): Promise<MyProfile> {
  const { data } = await client.get<MyProfileDto>('/users/me', { signal })
  return toMyProfile(data)
}

export const authRepository = { login, logout, changePassword, getMe }
