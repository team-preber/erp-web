import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuthStore } from '@/shared/auth/authStore'
import { ROUTES } from '@/shared/constants/routes'

// 로그인한 사용자만 하위 화면을 보여준다. 비로그인이면 원래 주소를 redirect로 넘겨 로그인 후 돌아오게 한다
export function RequireAuth() {
  // 1. 훅
  const location = useLocation()
  const status = useAuthStore((state) => state.status)

  // 2. 계산값
  const redirect = encodeURIComponent(location.pathname + location.search)

  // 4. 조기 반환
  // TODO(윤서): shared/ui Spinner가 생기면 전체 화면 로딩으로 교체. 지금은 refresh 확인이 짧아 빈 화면으로 둔다
  if (status === 'checking') return null
  if (status === 'guest') return <Navigate to={`${ROUTES.login}?redirect=${redirect}`} replace />

  // 5. JSX
  return <Outlet />
}
