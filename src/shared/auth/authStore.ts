import type { AuthSession, AuthUser } from '@/shared/auth/types.ts'
import { create } from 'zustand'

export type AuthStatus = 'checking' | 'authenticated' | 'guest'

type AuthState = {
  status: AuthStatus
  accessToken: string | null
  user: AuthUser | null
  // 세션 번호. 새로 로그인하거나 세션을 비울 때 1씩 올린다 (refresh로 토큰만 바뀔 때는 그대로)
  // refresh · 401 재시도가 끝났을 때 시작한 세션이 그대로인지 확인하는 데 쓴다
  sessionVersion: number
  // 로그인 · 비밀번호 변경(서버가 refresh 계열을 새로 만듦): 새 세션을 시작한다 (세션 번호 +1)
  startSession: (session: AuthSession) => void
  // refresh: 같은 세션의 토큰 · 사용자 정보만 바꾼다 (세션 번호 그대로)
  updateSession: (session: AuthSession) => void
  // 로그아웃 · refresh 실패: 세션을 비운다 (세션 번호 +1)
  clearSession: () => void
  // 서버가 비밀번호 변경 필요(403)를 알려 오면 켠다. 화면 이동은 RequireAuth가 한다
  requirePasswordChange: () => void
}

// 새로고침하면 checking으로 시작해서 AuthBootstrap이 refresh로 복구한다
export const useAuthStore = create<AuthState>()((set) => ({
  status: 'checking',
  accessToken: null,
  user: null,
  sessionVersion: 0,
  startSession: ({ accessToken, user }) =>
    set((state) => ({
      status: 'authenticated',
      accessToken,
      user,
      sessionVersion: state.sessionVersion + 1,
    })),
  updateSession: ({ accessToken, user }) => set({ status: 'authenticated', accessToken, user }),
  clearSession: () =>
    set((state) => ({
      status: 'guest',
      accessToken: null,
      user: null,
      sessionVersion: state.sessionVersion + 1,
    })),
  requirePasswordChange: () =>
    set((state) => (state.user ? { user: { ...state.user, shouldChangePassword: true } } : {})),
}))

/** 컴포넌트 밖에서 현재 세션 번호를 읽는다 */
export function getSessionVersion(): number {
  return useAuthStore.getState().sessionVersion
}

/** 컴포넌트 밖 (axios 인터셉터)에서 현재 access token을 읽는다*/
export function getAccessToken(): string | null {
  return useAuthStore.getState().accessToken
}
