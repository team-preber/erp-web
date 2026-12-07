import axios from 'axios'
import { toApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { toAuthUser, type AuthResponseDto } from '@/shared/auth/types'

let refreshPromise: Promise<string> | null = null

/** refresh 쿠키로 세션을 재발급하고 새 access token을 돌려준다. 동시 호출은 요청 하나를 같이 기다린다 */
export function refreshSession(): Promise<string> {
  refreshPromise ??= requestRefresh().finally(() => {
    refreshPromise = null
  })
  return refreshPromise
}

async function requestRefresh(): Promise<string> {
  try {
    // RTR: 같은 refresh 토큰이 두 번 쓰이면 계열 전체가 폐기되므로 탭 사이에서도 하나씩 보낸다
    const { data } = await navigator.locks.request('auth-refresh', () =>
      // client를 쓰면 401 인터셉터로 다시 들어오므로 기본 axios로 호출한다
      axios.post<AuthResponseDto>(`${import.meta.env.VITE_API_BASE_URL}/auth/refresh`, null, {
        withCredentials: true,
      }),
    )
    useAuthStore.getState().setSession(data.accessToken, toAuthUser(data.user))
    return data.accessToken
  } catch (error) {
    useAuthStore.getState().clearSession()
    throw toApiError(error)
  }
}
