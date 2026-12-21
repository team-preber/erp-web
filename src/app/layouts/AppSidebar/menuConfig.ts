import type { LucideIcon } from 'lucide-react'
import {
  Boxes,
  Building2,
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
import { BRANCH_ROLES, PERMISSIONS, isBranchRole } from '@/shared/auth/permissions'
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
  // 지점 계정에서 쓰는 이름. 지점은 조회만 하는 메뉴일 때
  branchLabel?: string
}

export type MenuGroup = {
  title: string
  items: readonly MenuItem[]
}

// 와이어프레임 공통 좌측 메뉴의 그룹 순서. 역할별로 볼 수 있는 메뉴가 없는 그룹은 통째로 숨긴다
export const MENU_GROUPS: readonly MenuGroup[] = [
  {
    title: '메뉴',
    items: [{ label: '대시보드', path: ROUTES.dashboard, icon: LayoutDashboard }],
  },
  {
    title: '관리',
    items: [
      { label: '사용자 관리', path: ROUTES.users, icon: Users, roles: PERMISSIONS['user.manage'] },
    ],
  },
  {
    title: '마스터',
    items: [
      { label: '부품 마스터', path: ROUTES.items, icon: Package },
      {
        label: '창고 관리',
        branchLabel: '창고 목록',
        path: ROUTES.warehouses,
        icon: Warehouse,
      },
    ],
  },
  {
    title: '재고',
    items: [
      { label: '재고 조회', path: ROUTES.inventory, icon: Boxes, isExact: true },
      { label: '재고 이력', path: ROUTES.inventoryMovements, icon: History },
    ],
  },
  {
    title: '구매/발주',
    items: [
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
    ],
  },
]

// 역할별로 볼 수 있는 메뉴만, 빈 그룹은 뺀다. 지점 계정은 branchLabel이 있으면 그 이름으로
export function getMenuGroupsForRole(role: Role): MenuGroup[] {
  const isBranch = isBranchRole(role)
  return MENU_GROUPS.map((group) => ({
    title: group.title,
    items: group.items
      .filter((menu) => !menu.roles || menu.roles.includes(role))
      .map((menu) => (isBranch && menu.branchLabel ? { ...menu, label: menu.branchLabel } : menu)),
  })).filter((group) => group.items.length > 0)
}
