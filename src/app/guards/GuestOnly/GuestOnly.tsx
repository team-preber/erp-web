import { Navigate, Outlet, useSearchParams } from 'react-router'
import { useAuthStore } from '@/shared/auth/authStore'
import { getSafeRedirect } from '@/shared/auth/safeRedirect'
import { ROUTES } from '@/shared/constants/routes'

// 로그인 화면은 비로그인 사용자만 본다.
// 다른 탭에서 이미 로그인했으면 새 탭의 refresh로 세션이 복구되므로, 로그인 화면 대신 원래 가려던 곳으로 보낸다
export function GuestOnly() {
  // 1. 훅
  const [searchParams] = useSearchParams()
  const status = useAuthStore((state) => state.status)
  const shouldChangePassword = useAuthStore((state) => state.user?.shouldChangePassword ?? false)

  // 4. 조기 반환
  // 세션 복구(refresh) 중에는 로그인 폼을 잠깐 보였다가 넘어가지 않도록 기다린다
  if (status === 'checking') return null
  if (status === 'authenticated') {
    const to = shouldChangePassword
      ? ROUTES.changePassword
      : getSafeRedirect(searchParams.get('redirect'))
    return <Navigate to={to} replace />
  }

  // 5. JSX
  return <Outlet />
}
