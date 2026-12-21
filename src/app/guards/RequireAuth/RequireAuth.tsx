import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuthStore } from '@/shared/auth/authStore'
import { ROUTES } from '@/shared/constants/routes'

// 로그인한 사용자만 하위 화면을 보여준다. 비로그인이면 원래 주소를 redirect로 넘겨 로그인 후 돌아오게 한다
export function RequireAuth() {
  // 1. 훅
  const location = useLocation()
  const status = useAuthStore((state) => state.status)
  const shouldChangePassword = useAuthStore((state) => state.user?.shouldChangePassword ?? false)

  // 2. 계산값
  const redirect = encodeURIComponent(location.pathname + location.search)
  const isChangePasswordPage = location.pathname === ROUTES.changePassword

  // 4. 조기 반환
  if (status === 'checking') return null
  if (status === 'guest') return <Navigate to={`${ROUTES.login}?redirect=${redirect}`} replace />
  // 임시 비밀번호 사용자는 비밀번호를 바꾸기 전까지 AU-02만 쓸 수 있다
  if (shouldChangePassword && !isChangePasswordPage) {
    return <Navigate to={ROUTES.changePassword} replace />
  }

  // 5. JSX
  return <Outlet />
}
