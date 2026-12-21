import { Navigate } from 'react-router'
import { ROUTES } from '@/shared/constants/routes'

// '/'로 들어오면 역할별 첫 화면으로 보낸다.
export function RoleHomeRedirect() {
  return <Navigate to={ROUTES.dashboard} replace />
}
