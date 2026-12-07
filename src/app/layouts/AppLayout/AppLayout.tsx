import { Outlet, useMatches, useNavigate } from 'react-router'
import { AppHeader } from '@/app/layouts/AppHeader/AppHeader'
import { AppSidebar } from '@/app/layouts/AppSidebar/AppSidebar'
import { getMenusForRole } from '@/app/layouts/AppSidebar/menuConfig'
import { getRouteTitle } from '@/app/routeHandle'
import { useAuthStore } from '@/shared/auth/authStore'
import { ROLE_LABEL } from '@/shared/auth/permissions'
import styles from './AppLayout.module.css'

export function AppLayout() {
    // 1. 훅
    const matches = useMatches()
    const navigate = useNavigate()
    const user = useAuthStore((state) => state.user)
    const clearSession = useAuthStore((state) => state.clearSession)

    // 2. 계산값
    const title = getRouteTitle(matches)

    // 3. 핸들러
    const handleLogout = () => {
        // features/auth 로그아웃 API 연결하고 mutation으로 교체
        clearSession()
        navigate('/login', { replace: true })
    }

    // 4. 조기 반환 — RequireAuth가 앞에서 막지만, 타입상 user가 null일 수 있어 한 번 더 확인
    if (!user) return null

    // 5. JSX
    return (
        <div className={styles.layout}>
            <AppSidebar menus={getMenusForRole(user.role)} />
            <div className={styles.main}>
                <AppHeader
                    title={title}
                    userName={user.name}
                    orgName={user.tenancy.name}
                    roleLabel={ROLE_LABEL[user.role]}
                    onLogout={handleLogout}
                />
                <main className={styles.content}>
                    <Outlet />
                </main>
            </div>
        </div>
    )
}
