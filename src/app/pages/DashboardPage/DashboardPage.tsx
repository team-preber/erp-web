import { PlaceholderPage } from '@/app/pages/PlaceholderPage/PlaceholderPage'
import { useAuthStore } from '@/shared/auth/authStore'
import { isBranchRole } from '@/shared/auth/permissions'
import { BranchDashboardPage } from '@/features/dashboard'

// /dashboard 하나에서 역할 그룹별로 DA-01(본사) · DA-02(지점)를 그린다
export function DashboardPage() {
  const role = useAuthStore((state) => state.user?.role)

  if (role !== undefined && isBranchRole(role)) return <BranchDashboardPage />
  // TODO(윤서): DA-01 본사 대시보드를 만들면 PlaceholderPage를 교체
  return <PlaceholderPage />
}
