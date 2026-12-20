import { usePermission } from '@/shared/auth/usePermission'

// 대시보드 경로 하나에서 본사, 지점 화면을 나눈다
export function useDashboardPageViewModel() {
  return { isHqDashboard: usePermission('dashboard.hq') }
}
