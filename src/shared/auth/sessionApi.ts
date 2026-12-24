import axios from 'axios'
import type { ApiResponse } from '@/shared/api/types'
import { unwrap } from '@/shared/api/unwrap'
import { toAuthSession, type AuthResponseDto } from '@/shared/auth/types'
import { ApiError, toApiError } from '@/shared/api/apiError.ts'
import { getSessionVersion, useAuthStore } from '@/shared/auth/authStore.ts'
import {
  traceRefreshFailure,
  traceRefreshSend,
  traceRefreshSuccess,
  traceRefreshWait,
} from '@/shared/auth/devAuthLogger'

// 요청 도중 로그아웃 · 새 로그인으로 세션이 바뀌었을 때 refresh 결과를 버리며 던지는 오류
export const SESSION_CHANGED_CODE = 'SESSION_CHANGED'

let refreshPromise: Promise<string> | null = null
// 지금 진행 중인 refresh를 시작한 세션 번호
let refreshVersion = -1

/** refresh 쿠키로 세션을 재발급하고 새 access token을 돌려준다. 같은 세션의 동시 호출은 요청 하나를 같이 기다린다 */
export function refreshSession(): Promise<string> {
  const version = getSessionVersion()
  // 세션이 바뀐 뒤에는 이전 세션의 refresh에 합류하지 않는다
  if (!refreshPromise || refreshVersion !== version) {
    const promise = requestRefresh(version).finally(() => {
      if (refreshPromise === promise) refreshPromise = null
    })
    refreshPromise = promise
    refreshVersion = version
  }
  return refreshPromise
}

async function requestRefresh(version: number): Promise<string> {
  // 개발 모드에서만 refresh 대기 · 요청 · 결과와 토큰 순번을 콘솔에 찍는다 (배포 빌드에서는 null)
  const trace = traceRefreshWait()
  try {
    // RTR: 같은 refresh 토큰이 두 번 쓰이면 계열 전체가 폐기되므로 탭 사이에서도 하나씩 보낸다
    const response = await navigator.locks.request('auth-refresh', async () => {
      traceRefreshSend(trace)
      // client를 쓰면 401 인터셉터로 다시 들어오므로 기본 axios로 호출한다
      const result = await axios.post<ApiResponse<AuthResponseDto>>(
        `${import.meta.env.VITE_API_BASE_URL}/auth/refresh`,
        null,
        { withCredentials: true },
      )
      traceRefreshSuccess(trace)
      return result
    })
    // 락을 기다리거나 응답을 받는 사이 로그아웃 · 새 로그인이 있었으면 이 결과는 쓰지 않는다
    if (getSessionVersion() !== version) {
      throw new ApiError(401, SESSION_CHANGED_CODE, '세션이 바뀌어 요청을 취소했습니다')
    }
    const session = toAuthSession(unwrap(response))
    // 다른 탭이 계정을 바꿨는데 알림보다 이 응답이 먼저 왔으면, 기다리던 요청이 새 계정으로 나가지 않게 막는다.
    // 세션은 아래 catch에서 비워지고, 곧 도착할 LOGIN 알림이 새 세션을 받는다
    const currentUser = useAuthStore.getState().user
    if (currentUser && currentUser.employeeNo !== session.user.employeeNo) {
      throw new ApiError(401, SESSION_CHANGED_CODE, '세션이 바뀌어 요청을 취소했습니다')
    }
    useAuthStore.getState().updateSession(session)
    return session.accessToken
  } catch (error) {
    traceRefreshFailure(trace, error)
    // 401 · 403(비활성) · 네트워크 오류 모두 세션을 끝낸다. 단, 그새 시작된 다른 세션은 건드리지 않는다
    if (getSessionVersion() === version) useAuthStore.getState().clearSession()
    throw toApiError(error)
  }
}
