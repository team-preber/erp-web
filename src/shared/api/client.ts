import axios from 'axios'
import { getAccessToken, getSessionVersion, useAuthStore } from '@/shared/auth/authStore.ts'
import { ApiError, toApiError } from '@/shared/api/apiError.ts'
import { refreshSession, SESSION_CHANGED_CODE } from '@/shared/auth/sessionApi.ts'
import { AUTH_ERROR_CODE } from '@/shared/auth/types.ts'
import { attachDevLogger } from '@/shared/api/devLogger'

declare module 'axios' {
  interface AxiosRequestConfig {
    // 401 후 재시도한 요청 표시. axios가 재시도 때 config를 새로 만들어도 이 값은 복사된다
    hasRetried?: boolean
    // 요청을 보낸 세션 번호. 401 재시도 · 403 처리는 같은 세션일 때만 한다
    sessionVersion?: number
  }
}

export const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  // Spring이 받는 배열 형식: status=A&status=B (기본값은 status[]=A)
  paramsSerializer: { indexes: null },
})

// 개발 모드 API 로그. refresh(sessionApi)는 기본 axios로 나가므로 둘 다 붙인다
attachDevLogger(client)
attachDevLogger(axios)

client.interceptors.request.use((config) => {
  // 401 재시도로 다시 들어와도 처음 보낸 세션 번호를 유지한다 (그래서 = 가 아니라 ??=)
  config.sessionVersion ??= getSessionVersion()
  const accessToken = getAccessToken()
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

client.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) throw toApiError(error)

    const { config, response } = error
    const apiError = toApiError(error)
    // 요청을 보낸 뒤 로그아웃 · 다른 계정 로그인이 있었는지
    const isSameSession = config?.sessionVersion === getSessionVersion()

    // 결정 E: 비밀번호 변경이 필요한 토큰이면 플래그만 켠다. 화면 이동은 RequireAuth가 한다
    if (apiError.status === 403 && apiError.code === AUTH_ERROR_CODE.PASSWORD_CHANGE_REQUIRED) {
      if (isSameSession) useAuthStore.getState().requirePasswordChange()
      throw apiError
    }

    // 토큰 없이 보낸 요청(로그인 실패 등)의 401과 이미 재시도한 요청은 refresh하지 않는다
    if (response?.status !== 401 || !config || !config.headers.Authorization || config.hasRetried) {
      throw apiError
    }
    // 이전 세션의 요청을 새 세션의 토큰으로 다시 보내지 않는다
    if (!isSameSession) {
      throw new ApiError(401, SESSION_CHANGED_CODE, '세션이 바뀌어 요청을 취소했습니다')
    }

    config.hasRetried = true
    try {
      const accessToken = await refreshSession()
      config.headers.Authorization = `Bearer ${accessToken}`
      return await client(config)
    } catch (retryError) {
      // refresh 실패면 세션은 이미 정리됐다. 화면 이동은 가드가 한다
      throw toApiError(retryError)
    }
  },
)
