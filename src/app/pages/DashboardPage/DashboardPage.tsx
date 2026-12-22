import { Suspense } from 'react'
import { useAuthStore } from '@/shared/auth/authStore'
import { isBranchRole } from '@/shared/auth/permissions'
import { BranchDashboardPage, HqDashboardPage } from '@/features/dashboard'

// /dashboard 하나에서 역할 그룹별로 본사, 지점 대시보드를 그린다
export function DashboardPage() {
  const role = useAuthStore((state) => state.user?.role)

  if (role !== undefined && isBranchRole(role)) return <BranchDashboardPage />
  return (
    <Suspense fallback={null}>
      <HqDashboardPage />
    </Suspense>
  )
}
