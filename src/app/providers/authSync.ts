import { AUTH_EVENT, listenOtherTabs } from '@/shared/auth/authChannel.ts'
import { refreshSession } from '@/shared/auth/sessionApi.ts'
import { useAuthStore } from '@/shared/auth/authStore.ts'
import { queryClient } from '@/app/providers/queryClient.ts'
import { router } from '@/app/router/router.tsx'
import { ROUTES } from '@/shared/constants/routes.ts'

/** 다른 탭의 로그인, 로그아웃, 비밀번호 변경을 이 탭에 반영한다. 앱을 시작할 때 한번만 부른다 */
export function startAuthSync() {
  listenOtherTabs((event) => {
    // 같은 계정이라 화면은 그대로 두고 토큰과 사용자 정보만 새로 받는다
    if (event === AUTH_EVENT.PASSWORD_CHANGED) {
      refreshSession().catch(() => {})
      return
    }

    // 세션 번호가 올라가서, 진행 중이던 이전 계정의 refresh 결과와 재시도가 버려진다
    useAuthStore.getState().clearSession()
    queryClient.clear()

    if (event === AUTH_EVENT.LOGIN) {
      // 이전 계정이 보던 화면으로 돌아가지 않고 대시보드에서 시작한다.
      void router.navigate(ROUTES.login, { replace: true })
      refreshSession().catch(() => {})
    }
  })
}
