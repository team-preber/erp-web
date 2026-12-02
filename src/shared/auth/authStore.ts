import type { AuthUser } from '@/shared/auth/types.ts'
import { create } from 'zustand'

export type AuthStatus = 'checking' | 'authenticated' | 'guest'

type AuthState = {
  status: AuthStatus
  accessToken: string | null
  user: AuthUser | null
  setSession: (accessToken: string, user: AuthUser) => void
  clearSession: () => void
}

// 새로고침하면 checking으로 시작해서 AuthBootstrap이 refresh로 복구한다
export const useAuthStore = create<AuthState>()((set) => ({
  status: 'checking',
  accessToken: null,
  user: null,
  setSession: (accessToken, user) => set({ status: 'authenticated', accessToken, user }),
  clearSession: () => set({ status: 'guest', accessToken: null, user: null }),
}))

/** 컴포넌트 밖 (axios 인터셉터)에서 현재 access token을 읽는다*/
export function getAccessToken(): string | null {
  return useAuthStore.getState().accessToken
}
