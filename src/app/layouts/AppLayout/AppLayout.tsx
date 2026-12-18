import { Outlet, useMatches, useNavigate } from 'react-router'
import { AppHeader } from '@/app/layouts/AppHeader/AppHeader'
import { AppSidebar } from '@/app/layouts/AppSidebar/AppSidebar'
import { getMenuGroupsForRole } from '@/app/layouts/AppSidebar/menuConfig'
import { getRouteTitle } from '@/app/routeHandle'
import { useAuthStore } from '@/shared/auth/authStore'
import { ROLE_LABEL } from '@/shared/auth/permissions'
import styles from './AppLayout.module.css'
import { useLogout } from '@/features/auth'
import { ROUTES } from '@/shared/constants/routes.ts'

export function AppLayout() {
  // 1. 훅
  const matches = useMatches()
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const logout = useLogout()

  // 2. 계산값
  const title = getRouteTitle(matches, user?.role)

  // 3. 핸들러
  const handleLogout = () => {
    // 화면을 먼저 옮기고 로그아웃한다. 순서가 반대면 RequireAuth가 먼저 반응해 /login?redirect=… 로 보낸다
    navigate(ROUTES.login, { replace: true })
    logout.mutate()
  }

  // 4. 조기 반환 — RequireAuth가 앞에서 막지만, 타입상 user가 null일 수 있어 한 번 더 확인
  if (!user) return null

  // 5. JSX
  return (
    <div className={styles.layout}>
      <AppSidebar groups={getMenuGroupsForRole(user.role)} />
      <div className={styles.main}>
        <AppHeader
          title={title}
          userName={user.name}
          roleLabel={ROLE_LABEL[user.role]}
          // TODO(지석): 프로필 사진 API가 정해지면 profileImageUrl 연결
          onLogout={handleLogout}
        />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
