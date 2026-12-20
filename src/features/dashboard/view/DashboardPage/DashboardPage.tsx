import { Construction } from 'lucide-react'
import { HqDashboardPage } from '@/features/dashboard/view/HqDashboardPage/HqDashboardPage'
import { useDashboardPageViewModel } from '@/features/dashboard/viewmodel/useDashboardPageViewModel'
import styles from './DashboardPage.module.css'

// 본사(ADMIN, HQ)는 본사 대시보드, 지점은 지점 대시보드 (지점은 아직 준비 중)
export function DashboardPage() {
  const vm = useDashboardPageViewModel()

  if (vm.isHqDashboard) return <HqDashboardPage />

  return (
    <div className={styles.placeholder} role="status">
      <Construction className={styles.icon} aria-hidden />
      <h1 className={styles.title}>대시보드</h1>
      <p className={styles.description}>준비 중인 화면입니다.</p>
    </div>
  )
}
