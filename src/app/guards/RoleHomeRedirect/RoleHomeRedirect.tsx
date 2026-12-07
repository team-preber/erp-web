import { Navigate } from 'react-router'
import { ROUTES } from '@/shared/constants/routes'

// '/'로 들어오면 역할별 첫 화면으로 보낸다.
// 지금은 DashboardPage 하나가 본사(DA-01) · 지점(DA-02)을 나눠 그리므로 모든 역할이 대시보드로 간다
// TODO(윤서): 역할별 첫 화면이 달라지면 여기서 role로 분기
export function RoleHomeRedirect() {
  return <Navigate to={ROUTES.dashboard} replace />
}
