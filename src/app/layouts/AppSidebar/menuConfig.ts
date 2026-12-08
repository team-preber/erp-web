import type { LucideIcon } from 'lucide-react'
import {
  Bell,
  Boxes,
  Building2,
  ChartColumn,
  History,
  LayoutDashboard,
  Package,
  ScanBarcode,
  ShoppingCart,
  Store,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react'
import { BRANCH_ROLES, PERMISSIONS } from '@/shared/auth/permissions'
import type { Role } from '@/shared/auth/permissions'
import { ROUTES } from '@/shared/constants/routes'

export type MenuItem = {
  label: string
  path: string
  icon: LucideIcon
  // 생략하면 로그인한 모든 역할에 보인다. 라우트 handle.roles와 같은 PERMISSIONS 키를 써서 어긋나지 않게 한다
  roles?: readonly Role[]
  // 하위 경로가 다른 메뉴일 때 정확히 같은 주소에서만 선택 표시 (/inventory vs /inventory/movements)
  isExact?: boolean
}

export const MENU_ITEMS: readonly MenuItem[] = [
  { label: '대시보드', path: ROUTES.dashboard, icon: LayoutDashboard },
  { label: '사용자 관리', path: ROUTES.users, icon: Users, roles: PERMISSIONS['user.manage'] },
  { label: '부품 마스터', path: ROUTES.items, icon: Package },
  { label: '창고 관리', path: ROUTES.warehouses, icon: Warehouse },
  { label: '재고 조회', path: ROUTES.inventory, icon: Boxes, isExact: true },
  { label: '재고 이력', path: ROUTES.inventoryMovements, icon: History },
  {
    label: '구매 주문',
    path: ROUTES.purchaseOrders,
    icon: ShoppingCart,
    roles: PERMISSIONS['po.view'],
  },
  {
    label: '공급사 관리',
    path: ROUTES.vendors,
    icon: Building2,
    roles: PERMISSIONS['vendor.manage'],
  },
  { label: '발주 요청', path: ROUTES.salesOrders, icon: Truck, roles: PERMISSIONS['so.view'] },
  { label: '내 지점 발주', path: ROUTES.branchOrders, icon: Store, roles: BRANCH_ROLES },
  { label: '현장 출고', path: ROUTES.fieldOutbound, icon: ScanBarcode, roles: BRANCH_ROLES },
  {
    label: '지점 매출',
    path: ROUTES.salesReport,
    icon: ChartColumn,
    roles: PERMISSIONS['salesReport.view'],
  },
  { label: '알림', path: ROUTES.notifications, icon: Bell },
]

// 역할별로 볼 수 있는 메뉴만
export function getMenusForRole(role: Role): MenuItem[] {
  return MENU_ITEMS.filter((menu) => !menu.roles || menu.roles.includes(role))
}
