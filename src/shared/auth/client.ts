import axios from 'axios'
import { getAccessToken } from '@/shared/auth/authStore.ts'
import { toApiError } from '@/shared/api/apiError.ts'
import { refreshSession } from '@/shared/auth/sessionApi.ts'

declare module 'axios' {
  interface AxiosRequestConfig {
    // 401 후 재시도한 요청 표시. axios가 재시도 때 config를 새로 만들어도 이 값은 복사된다
    hasRetried?: boolean
  }
}

export const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  // Spring이 받는 배열 형식: status=A&status=B (기본값은 status[]=A)
  paramsSerializer: { indexes: null },
})

client.interceptors.request.use((config) => {
  const accessToken = getAccessToken()
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

client.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) throw toApiError(error)

    const {config, response} = error
    // 토큰ㅇ 없이 보낸 요청(로그인 실패 등)의 401과 이미 재시도한 요청은 refresh하지 않는다
    if (
      response?.status === 401 ||
      !config ||
      !config.headers.Authorization ||
      config.hasRetried
    ) {
      throw toApiError(error)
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
