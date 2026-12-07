import type {
  ChangePasswordRequest,
  LoginRequest,
  Session,
} from '@/features/auth/model/auth.types.ts'
import { client } from '@/shared/api/client.ts'
import { type AuthResponseDto, toAuthUser } from '@/shared/auth/types.ts'

async function login(request: LoginRequest): Promise<Session> {
  const { data } = await client.post<AuthResponseDto>('/auth/login', request)
  return { accessToken: data.accessToken, user: toAuthUser(data.user) }
}

//서버가 refresh token을 폐기하고 쿠키를 지운다
async function logout(): Promise<void> {
  await client.post('/auth/logout')
}

async function changePassword(request: ChangePasswordRequest): Promise<void> {
  await client.patch('/auth/password', request)
}

export const authRepository = { login, logout, changePassword }
