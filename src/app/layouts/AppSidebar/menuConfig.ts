import type { LucideIcon } from 'lucide-react'
import {
    Bell,
    Boxes,
    Building2,
    ChartColumn,
    LayoutDashboard,
    Package,
    ShoppingCart,
    Store,
    Truck,
    Users,
    Warehouse,
} from 'lucide-react'
import { ALL_ROLES, BRANCH_ROLES, HQ_ROLES, ROLES } from '@/shared/auth/permissions'
import type { Role } from '@/shared/auth/permissions'

export type MenuItem = {
    label: string
    path: string
    icon: LucideIcon
    roles: readonly Role[]
}

// 라우트 handle의 roles와 같은 상수를 써서 메뉴 · 라우트가 어긋나지 않게 한다
export const MENU_ITEMS: readonly MenuItem[] = [
    { label: '대시보드', path: '/dashboard', icon: LayoutDashboard, roles: ALL_ROLES },
    { label: '사용자 관리', path: '/users', icon: Users, roles: [ROLES.ADMIN] },
    { label: '부품 마스터', path: '/items', icon: Package, roles: HQ_ROLES },
    { label: '창고 관리', path: '/warehouses', icon: Warehouse, roles: HQ_ROLES },
    { label: '재고 조회', path: '/inventory', icon: Boxes, roles: ALL_ROLES },
    { label: '재고 이력', path: '/inventory', icon: Boxes, roles: ALL_ROLES },
    { label: '구매 주문', path: '/purchase-orders', icon: ShoppingCart, roles: HQ_ROLES },
    { label: '공급사 관리', path: '/vendors', icon: Building2, roles: [ROLES.ADMIN, ROLES.HQ_MANAGER] },
    { label: '발주 요청', path: '/sales-orders', icon: Truck, roles: HQ_ROLES },
    { label: '내 지점 발주', path: '/branch-orders', icon: Store, roles: BRANCH_ROLES },
    { label: '지점 매출', path: '/sales-report', icon: ChartColumn, roles: BRANCH_ROLES },
    { label: '알림', path: '/notifications', icon: Bell, roles: ALL_ROLES }

]

// role로 볼수 있는 메뉴만 걸러냄
export function getMenusForRole(role: Role): MenuItem[] {
    return MENU_ITEMS.filter((menu) => menu.roles.includes(role))
}
