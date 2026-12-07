import { Outlet, useMatches } from 'react-router'
import { ForbiddenPage } from '@/app/pages/ForbiddenPage/ForbiddenPage.tsx'
import { getRouteRoles } from '@/app/routeHandle.ts'
import { useAuthStore } from '@/shared/auth/authStore.ts'

// 권한이 없어도 URL 유지 -> 본문에 403 띄움
export function RoleGuard() {
    const matches = useMatches()
    const role = useAuthStore((state) => state.user?.role)

    const allowedRoles = getRouteRoles(matches)
    const isAllowed = !allowedRoles || (role !== undefined && allowedRoles.includes(role))

    if (!isAllowed) return <ForbiddenPage />  // 권한 없을시 forbidden

    return <Outlet />
}