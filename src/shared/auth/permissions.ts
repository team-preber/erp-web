export const ROLE = {
  ADMIN: 'ADMIN',
  HQ_MANAGER: 'HQ_MANAGER',
  HQ_STAFF: 'HQ_STAFF',
  BRANCH_MANAGER: 'BRANCH_MANAGER',
  BRANCH_STAFF: 'BRANCH_STAFF',
} as const

export type Role = (typeof ROLE)[keyof typeof ROLE]

// TODO(지석): 와이어프레임 표기와 맞춰 확정
export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: '시스템 관리자',
  HQ_MANAGER: '본사 매니저',
  HQ_STAFF: '본사 직원',
  BRANCH_MANAGER: '지점 매니저',
  BRANCH_STAFF: '지점 직원',
}

export const HQ_ROLES: readonly Role[] = [ROLE.HQ_MANAGER, ROLE.HQ_STAFF]
export const BRANCH_ROLES: readonly Role[] = [ROLE.BRANCH_MANAGER, ROLE.BRANCH_STAFF]

/** 본사 role인지 판단한다 */
export function isHqRole(role: Role): boolean {
  return HQ_ROLES.includes(role)
}

/** 지점 role인지 판단한다 */
export function isBranchRole(role: Role): boolean {
  return BRANCH_ROLES.includes(role)
}

// --- 로그인 소속 ---
export const AFFILIATION = {
  ADMIN: 'ADMIN',
  HQ: 'HQ',
  BRANCH: 'BRANCH',
} as const

export type Affiliation = (typeof AFFILIATION)[keyof typeof AFFILIATION]

export const AFFILIATION_LABEL: Record<Affiliation, string> = {
  ADMIN: '관리자',
  HQ: '본사',
  BRANCH: '지점',
}

/** role이 속한 로그인 소속을 반환한다 */
export function getAffiliation(role: Role): Affiliation {
  if (role === ROLE.ADMIN) return AFFILIATION.ADMIN
  return isHqRole(role) ? AFFILIATION.HQ : AFFILIATION.BRANCH
}

// --- 권한 매트릭스 ---

// 조회 전원인 화면 (부품 · 창고 · 재고 조회)은 권한 키를 두지 않는다
export const PERMISSION_KEYS = [
  'user.manage',
  'item.write',
  'warehouse.write',
  'inventory.adjust',
  'vendor.manage',
  'po.view',
  'po.create',
  'po.receive',
  'po.cancel',
  'so.view',
  'so.approve',
  'branchOrder.create',
  'branchOrder.receive',
  'dashboard.hq',
  // TODO(지석): BRANCH_STAFF 금액 공개 여부 확정 후 'amount.view' 추가
] as const

export type Permission = (typeof PERMISSION_KEYS)[number]

const ADMIN_ONLY: readonly Role[] = [ROLE.ADMIN]
const ADMIN_AND_HQ: readonly Role[] = [ROLE.ADMIN, ROLE.HQ_MANAGER, ROLE.HQ_STAFF]
const ADMIN_AND_HQ_MANAGER: readonly Role[] = [ROLE.ADMIN, ROLE.HQ_MANAGER]

export const PERMISSIONS: Record<Permission, readonly Role[]> = {
  'user.manage': ADMIN_ONLY,
  'item.write': ADMIN_AND_HQ,
  'warehouse.write': ADMIN_AND_HQ_MANAGER,
  'inventory.adjust': ADMIN_AND_HQ_MANAGER,
  'vendor.manage': ADMIN_AND_HQ_MANAGER,
  'po.view': ADMIN_AND_HQ,
  'po.create': ADMIN_AND_HQ,
  'po.receive': ADMIN_AND_HQ,
  'po.cancel': ADMIN_AND_HQ_MANAGER,
  'so.view': ADMIN_AND_HQ,
  // 승인(=출고) · 거절 공용. TODO(지석): HQ_STAFF 승인 권한 확정 (안내북 p.185는 승인 X · 출고 O)
  'so.approve': ADMIN_AND_HQ_MANAGER,
  'branchOrder.create': BRANCH_ROLES,
  'branchOrder.receive': BRANCH_ROLES,
  // 본사 대시보드 (지점은 지점 대시보드)
  'dashboard.hq': ADMIN_AND_HQ,
}

/** role이 해당 권한을 가졌는지 판단한다 */
export function can(role: Role, permission: Permission): boolean {
  return PERMISSIONS[permission].includes(role)
}
