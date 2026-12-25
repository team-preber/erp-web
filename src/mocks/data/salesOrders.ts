import { mockItems } from '@/mocks/data/items'
import { addDays, todayKst } from '@/mocks/data/purchaseOrders'
import { mockMovements } from '@/mocks/data/stocks'
import { findMockUserById, mockUsers, type MockUser } from '@/mocks/data/users'
import { findMockWarehouse, mockWarehouses } from '@/mocks/data/warehouses'
import { isBranchRole, ROLE, type Role } from '@/shared/auth/permissions'
import { USER_STATUS } from '@/shared/auth/types'

// 판매 주문(SO) 목. 명세: .claude-local/api-spec/sales-service (API SO-01~08)
// features 타입을 import하지 않고 명세 모양만 따른다

export type MockSalesOrderStatus =
  'REQUESTED' | 'APPROVING' | 'APPROVED' | 'RECEIVING' | 'REJECTED' | 'CANCELED' | 'RECEIVED'
export type MockUrgency = 'NORMAL' | 'URGENT'
type MockHistoryAction = 'REQUEST' | 'APPROVE' | 'REJECT' | 'CANCEL' | 'RECEIVE'
export type MockSalesOrderAction = 'APPROVE' | 'REJECT' | 'CANCEL' | 'RECEIVE'

export type MockSalesOrderLine = {
  lineNumber: number
  itemId: number
  // 요청 당시 스냅샷
  itemSku: string
  itemName: string
  unit: string
  urgency: MockUrgency
  quantity: number
  unitPrice: number
}

type MockSalesOrderHistory = {
  action: MockHistoryAction
  previousStatus: MockSalesOrderStatus | null
  newStatus: MockSalesOrderStatus
  reasonCode: string | null
  memo: string | null
  // 실행자 스냅샷
  actorUserId: number
  actorName: string
  actorRole: Role
  createdAt: string
}

export type MockSalesOrder = {
  id: number
  orderNumber: string
  status: MockSalesOrderStatus
  // 요청 지점 창고(= 수신 창고)와 출고 창고(지점의 담당 공급 창고). 이름은 요청 시 스냅샷
  branchWarehouseId: number
  branchWarehouseName: string
  shippingWarehouseId: number
  shippingWarehouseName: string
  requestedByUserId: number
  requestedByName: string
  requestedAt: string
  desiredArrivalDate: string
  requestMemo: string | null
  approvedByUserId: number | null
  approvedByName: string | null
  approvedAt: string | null
  arrivalDate: string | null
  arrivalMemo: string | null
  receivedByUserId: number | null
  receivedByName: string | null
  receivedAt: string | null
  // 낙관적 락. 상태가 바뀔 때마다 1 증가
  version: number
  lines: MockSalesOrderLine[]
  // 오래된 순
  histories: MockSalesOrderHistory[]
}

const DAY_MS = 24 * 60 * 60 * 1000

/** 날짜 + 시각 → KST 일시 ("2026-12-14", "09:30" → "2026-12-14T09:30:00+09:00") */
function kstDateTime(date: string, time: string): string {
  return `${date}T${time}:00+09:00`
}

/** 일시의 KST 날짜 */
export function toKstDate(dateTime: string): string {
  return new Date(Date.parse(dateTime) + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

// 재고 이력 목에 이미 가짜 SO 번호(SO-2026-0001…)가 있어서 그 뒤부터 번호를 매긴다
const FIRST_ORDER_ID =
  Math.max(
    0,
    ...mockMovements
      .filter((movement) => movement.referenceType === 'SALES_ORDER')
      .map((movement) => movement.referenceId ?? 0),
  ) + 1

export function toSalesOrderNumber(id: number, requestedAt: string): string {
  return `SO-${requestedAt.slice(0, 4)}-${String(id).padStart(4, '0')}`
}

function snapshotLine(
  lineNumber: number,
  sku: string,
  quantity: number,
  urgency: MockUrgency,
): MockSalesOrderLine {
  const item = mockItems.find((candidate) => candidate.sku === sku)
  if (!item) throw new Error(`목 부품이 없습니다: ${sku}`)
  return {
    lineNumber,
    itemId: item.id,
    itemSku: item.sku,
    itemName: item.name,
    unit: item.unit,
    urgency,
    quantity,
    unitPrice: item.unitPrice,
  }
}

export function toActor(user: MockUser) {
  return { actorUserId: user.id, actorName: user.name, actorRole: user.role }
}

/** 상태를 바꾸고 이력 한 건을 남긴다 (version +1) */
export function transition(
  order: MockSalesOrder,
  action: Exclude<MockHistoryAction, 'REQUEST'>,
  newStatus: MockSalesOrderStatus,
  actor: MockUser,
  createdAt: string,
  reason: { reasonCode?: string; memo?: string | null } = {},
) {
  order.histories.push({
    action,
    previousStatus: order.status,
    newStatus,
    reasonCode: reason.reasonCode ?? null,
    memo: reason.memo ?? null,
    ...toActor(actor),
    createdAt,
  })
  order.status = newStatus
  order.version += 1
}

// --- 시드 ---

const ADMIN_ID = 1
const HQ_MANAGER_ID = 2 // HQ001 김영희

// 지점 창고의 활성 사용자 중 그 역할의 첫 번째 (없으면 다른 역할)
function pickRequester(warehouseId: number, requester: 'manager' | 'staff'): MockUser | undefined {
  const users = mockUsers.filter(
    (user) =>
      user.warehouseId === warehouseId &&
      isBranchRole(user.role) &&
      user.status === USER_STATUS.ACTIVE,
  )
  const role = requester === 'manager' ? ROLE.BRANCH_MANAGER : ROLE.BRANCH_STAFF
  return users.find((user) => user.role === role) ?? users[0]
}

function branchWarehouseId(name: string): number {
  const warehouse = mockWarehouses.find(
    (candidate) => candidate.type === 'BRANCH' && candidate.name === name,
  )
  if (!warehouse) throw new Error(`목 지점 창고가 없습니다: ${name}`)
  return warehouse.id
}

type OrderSeed = {
  branch: string
  // 요청자 역할. 직원 요청은 본인만 취소할 수 있어서 둘 다 둔다
  requester: 'manager' | 'staff'
  requestedDaysAgo: number
  // 요청일 기준 도착 희망일
  desiredAfterDays: number
  lines: [sku: string, quantity: number, isUrgent?: boolean][]
  requestMemo?: string
  // 요청 이후 흐름. 일수는 요청일 기준
  approve?: { afterDays: number; by?: number }
  receive?: { afterDays: number; arrivalMemo?: string }
  reject?: { afterDays: number; reasonCode: string; memo?: string }
  cancel?: { afterDays: number; reasonCode: string; memo?: string; byHq?: boolean }
}

// 오늘 기준 상대 날짜라 언제 열어도 지연 · 진행 중 주문이 보인다
const ORDER_SEEDS: OrderSeed[] = [
  // 서울 강남지점 (출고: 서울 창고) — 페르소나 BR001(점장) · BR003(직원)
  {
    branch: '서울 강남지점',
    requester: 'staff',
    requestedDaysAgo: 0,
    desiredAfterDays: 3,
    lines: [
      ['BRK-PAD-FR-001', 4, true],
      ['OIL-FLT-001', 10],
    ],
    requestMemo: '주말 수리 예약 대비',
  },
  {
    branch: '서울 강남지점',
    requester: 'manager',
    requestedDaysAgo: 6,
    desiredAfterDays: 3,
    lines: [
      ['WPR-BLD-24', 12],
      ['AIR-FLT-002', 8],
    ],
  },
  {
    branch: '서울 강남지점',
    requester: 'manager',
    requestedDaysAgo: 5,
    desiredAfterDays: 3,
    lines: [['ENG-OIL-5W30-4L', 20, true]],
    approve: { afterDays: 1 },
  },
  {
    branch: '서울 강남지점',
    requester: 'staff',
    requestedDaysAgo: 2,
    desiredAfterDays: 5,
    lines: [
      ['BAT-12V-60', 3],
      ['SPK-PLG-IRD-04', 8],
    ],
    approve: { afterDays: 1, by: ADMIN_ID },
  },
  {
    branch: '서울 강남지점',
    requester: 'manager',
    requestedDaysAgo: 20,
    desiredAfterDays: 4,
    lines: [
      ['OIL-FLT-001', 30],
      ['CAB-FLT-003', 10],
    ],
    approve: { afterDays: 1 },
    receive: { afterDays: 3, arrivalMemo: '박스 1개 외관 손상, 내용물 이상 없음' },
  },
  {
    branch: '서울 강남지점',
    requester: 'staff',
    requestedDaysAgo: 10,
    desiredAfterDays: 3,
    lines: [['BRK-PAD-RR-001', 6]],
    reject: { afterDays: 1, reasonCode: 'DUPLICATE_REQUEST', memo: '같은 주에 같은 요청이 있음' },
  },
  {
    branch: '서울 강남지점',
    requester: 'staff',
    requestedDaysAgo: 8,
    desiredAfterDays: 2,
    lines: [['TIR-205-55-16', 4]],
    cancel: { afterDays: 0, reasonCode: 'INPUT_ERROR' },
  },
  // 기본 조회 기간(최근 90일) 밖
  {
    branch: '서울 강남지점',
    requester: 'manager',
    requestedDaysAgo: 100,
    desiredAfterDays: 3,
    lines: [['OIL-FLT-001', 20]],
    approve: { afterDays: 1 },
    receive: { afterDays: 2 },
  },
  // 부산 광안리지점 (출고: 부산 창고). 브레이크 패드(전)는 부산 창고에 7개뿐 → 승인하면 재고 부족 409
  {
    branch: '부산 광안리지점',
    requester: 'manager',
    requestedDaysAgo: 0,
    desiredAfterDays: 2,
    lines: [
      ['BRK-PAD-FR-001', 10, true],
      ['OIL-FLT-001', 5],
    ],
    requestMemo: '재고 부족 승인 실패 확인용',
  },
  {
    branch: '부산 광안리지점',
    requester: 'manager',
    requestedDaysAgo: 3,
    desiredAfterDays: 4,
    lines: [['ENG-OIL-5W30-1L', 12]],
    approve: { afterDays: 1 },
  },
  {
    branch: '부산 광안리지점',
    requester: 'manager',
    requestedDaysAgo: 12,
    desiredAfterDays: 3,
    lines: [
      ['AIR-FLT-002', 6],
      ['WPR-BLD-24', 6],
    ],
    approve: { afterDays: 1 },
    receive: { afterDays: 2 },
  },
  // 대구 수성지점 (출고: 대구 창고)
  {
    branch: '대구 수성지점',
    requester: 'manager',
    requestedDaysAgo: 2,
    desiredAfterDays: 2,
    lines: [
      ['SHK-ABS-FR-11', 2, true],
      ['STB-LNK-FR-01', 2, true],
    ],
  },
  {
    branch: '대구 수성지점',
    requester: 'manager',
    requestedDaysAgo: 4,
    desiredAfterDays: 5,
    lines: [['HLT-LED-LH-01', 2]],
    cancel: { afterDays: 1, reasonCode: 'STOCK_UNAVAILABLE', byHq: true },
  },
  // 광주 상무지점 (출고: 광주 창고)
  {
    branch: '광주 상무지점',
    requester: 'manager',
    requestedDaysAgo: 3,
    desiredAfterDays: 6,
    lines: [
      ['OIL-FLT-001', 15],
      ['SPK-PLG-PLT-04', 8],
    ],
  },
  {
    branch: '광주 상무지점',
    requester: 'manager',
    requestedDaysAgo: 25,
    desiredAfterDays: 3,
    lines: [['BAT-12V-80', 2]],
    approve: { afterDays: 1 },
    receive: { afterDays: 2 },
  },
  // 대전 둔산지점 (출고: 대전 창고)
  {
    branch: '대전 둔산지점',
    requester: 'manager',
    requestedDaysAgo: 1,
    desiredAfterDays: 3,
    lines: [['TIM-BLT-V6-02', 2]],
    approve: { afterDays: 1 },
  },
  {
    branch: '대전 둔산지점',
    requester: 'manager',
    requestedDaysAgo: 15,
    desiredAfterDays: 3,
    lines: [['GEAR-OIL-75W90-1L', 6]],
    reject: { afterDays: 1, reasonCode: 'OTHER', memo: '다음 달 정기 보충분에 포함' },
  },
]

// 처리 대기 목록의 페이지 이동 확인용. 지점과 부품을 돌아가며 채운다
const BULK_ORDER_COUNT = 30
const BULK_BRANCHES = [
  '서울 강남지점',
  '부산 광안리지점',
  '대구 수성지점',
  '광주 상무지점',
  '대전 둔산지점',
]
const BULK_SKUS = ['OIL-FLT-001', 'AIR-FLT-002', 'WPR-BLD-24', 'CAB-FLT-003']

function bulkSeed(index: number): Pick<OrderSeed, 'branch' | 'requester' | 'lines'> {
  return {
    branch: BULK_BRANCHES[index % BULK_BRANCHES.length],
    requester: index % 2 === 0 ? 'manager' : 'staff',
    lines: [[BULK_SKUS[index % BULK_SKUS.length], 2 + (index % 5)]],
  }
}

// 승인 대기: 1~10일 전에 요청, 도착 희망일은 모레
const BULK_REQUESTED_SEEDS = Array.from({ length: BULK_ORDER_COUNT }, (_, index): OrderSeed => {
  const requestedDaysAgo = 1 + (index % 10)
  return { ...bulkSeed(index), requestedDaysAgo, desiredAfterDays: requestedDaysAgo + 2 }
})

// 도착 지연: 승인됐지만 도착 희망일이 1~15일 지남
const BULK_OVERDUE_SEEDS = Array.from({ length: BULK_ORDER_COUNT }, (_, index): OrderSeed => ({
  ...bulkSeed(index),
  requestedDaysAgo: 4 + (index % 15),
  desiredAfterDays: 3,
  approve: { afterDays: 1 },
}))

function buildOrder(seed: OrderSeed, index: number): MockSalesOrder {
  const id = FIRST_ORDER_ID + index
  const branchId = branchWarehouseId(seed.branch)
  const branch = findMockWarehouse(branchId)
  const shipping = findMockWarehouse(branch?.supplyWarehouseId ?? 0)
  const requester = pickRequester(branchId, seed.requester)
  const hqManager = findMockUserById(HQ_MANAGER_ID)
  if (!branch || !shipping || !requester || !hqManager) {
    throw new Error(`판매 주문 시드를 만들 수 없습니다: ${seed.branch}`)
  }

  const requestDate = addDays(todayKst(), -seed.requestedDaysAgo)
  const at = (afterDays: number, time: string) => kstDateTime(addDays(requestDate, afterDays), time)
  const requestedAt = at(0, '09:20')

  const order: MockSalesOrder = {
    id,
    orderNumber: toSalesOrderNumber(id, requestedAt),
    status: 'REQUESTED',
    branchWarehouseId: branch.id,
    branchWarehouseName: branch.name,
    shippingWarehouseId: shipping.id,
    shippingWarehouseName: shipping.name,
    requestedByUserId: requester.id,
    requestedByName: requester.name,
    requestedAt,
    desiredArrivalDate: addDays(requestDate, seed.desiredAfterDays),
    requestMemo: seed.requestMemo ?? null,
    approvedByUserId: null,
    approvedByName: null,
    approvedAt: null,
    arrivalDate: null,
    arrivalMemo: null,
    receivedByUserId: null,
    receivedByName: null,
    receivedAt: null,
    version: 0,
    lines: seed.lines.map(([sku, quantity, isUrgent], lineIndex) =>
      snapshotLine(lineIndex + 1, sku, quantity, isUrgent ? 'URGENT' : 'NORMAL'),
    ),
    histories: [
      {
        action: 'REQUEST',
        previousStatus: null,
        newStatus: 'REQUESTED',
        reasonCode: null,
        memo: null,
        ...toActor(requester),
        createdAt: requestedAt,
      },
    ],
  }

  if (seed.approve) {
    const approver = findMockUserById(seed.approve.by ?? HQ_MANAGER_ID) ?? hqManager
    const approvedAt = at(seed.approve.afterDays, '14:05')
    transition(order, 'APPROVE', 'APPROVED', approver, approvedAt)
    order.approvedByUserId = approver.id
    order.approvedByName = approver.name
    order.approvedAt = approvedAt
  }
  if (seed.receive) {
    const receivedAt = at(seed.receive.afterDays, '10:40')
    transition(order, 'RECEIVE', 'RECEIVED', requester, receivedAt)
    order.arrivalDate = toKstDate(receivedAt)
    order.arrivalMemo = seed.receive.arrivalMemo ?? null
    order.receivedByUserId = requester.id
    order.receivedByName = requester.name
    order.receivedAt = receivedAt
  }
  if (seed.reject) {
    transition(order, 'REJECT', 'REJECTED', hqManager, at(seed.reject.afterDays, '11:15'), {
      reasonCode: seed.reject.reasonCode,
      memo: seed.reject.memo,
    })
  }
  if (seed.cancel) {
    const actor = seed.cancel.byHq ? hqManager : requester
    transition(order, 'CANCEL', 'CANCELED', actor, at(seed.cancel.afterDays, '16:30'), {
      reasonCode: seed.cancel.reasonCode,
      memo: seed.cancel.memo,
    })
  }
  return order
}

// 새로고침하면 처음 상태로 돌아간다
export const mockSalesOrders: MockSalesOrder[] = [
  ...ORDER_SEEDS,
  ...BULK_REQUESTED_SEEDS,
  ...BULK_OVERDUE_SEEDS,
].map(buildOrder)

export function findMockSalesOrder(id: number): MockSalesOrder | undefined {
  return mockSalesOrders.find((order) => order.id === id)
}

export function nextMockSalesOrderId(): number {
  return Math.max(FIRST_ORDER_ID - 1, ...mockSalesOrders.map((order) => order.id)) + 1
}

// --- 계산값 ---

/** 진행 중: 요청, 승인과 각 처리 중 (APPROVING, RECEIVING) */
export function isActiveSalesOrder(order: MockSalesOrder): boolean {
  return ['REQUESTED', 'APPROVING', 'APPROVED', 'RECEIVING'].includes(order.status)
}

/** 지연: 진행 중이고 도착 희망일이 KST 오늘보다 이전. 지연 아니면 0 */
export function overdueDaysOf(order: MockSalesOrder): number {
  if (!isActiveSalesOrder(order)) return 0
  const days = Math.round((Date.parse(todayKst()) - Date.parse(order.desiredArrivalDate)) / DAY_MS)
  return Math.max(0, days)
}

export function urgencyOf(order: MockSalesOrder): MockUrgency {
  return order.lines.some((line) => line.urgency === 'URGENT') ? 'URGENT' : 'NORMAL'
}

/** 지점 역할은 자기 지점 창고 주문만 볼 수 있다 */
export function canViewSalesOrder(user: MockUser, order: MockSalesOrder): boolean {
  return !isBranchRole(user.role) || user.warehouseId === order.branchWarehouseId
}

/** 취소 권한: 본사 승인권자, 점장(자기 지점), 직원(본인 요청) */
export function canCancelSalesOrder(user: MockUser, order: MockSalesOrder): boolean {
  if (user.role === ROLE.ADMIN || user.role === ROLE.HQ_MANAGER) return true
  if (user.warehouseId !== order.branchWarehouseId) return false
  if (user.role === ROLE.BRANCH_MANAGER) return true
  return user.role === ROLE.BRANCH_STAFF && order.requestedByUserId === user.id
}

export function isApprover(user: MockUser): boolean {
  return user.role === ROLE.ADMIN || user.role === ROLE.HQ_MANAGER
}

/** 지금 이 사용자가 할 수 있는 동작 (서버 계산값). 화면은 이 값으로 버튼을 보여 준다. 처리 중이면 없음 */
export function availableActionsOf(order: MockSalesOrder, user: MockUser): MockSalesOrderAction[] {
  const actions: MockSalesOrderAction[] = []
  if (order.status === 'REQUESTED') {
    if (isApprover(user)) actions.push('APPROVE', 'REJECT')
    if (canCancelSalesOrder(user, order)) actions.push('CANCEL')
  }
  if (
    order.status === 'APPROVED' &&
    isBranchRole(user.role) &&
    user.warehouseId === order.branchWarehouseId
  ) {
    actions.push('RECEIVE')
  }
  return actions
}

// --- 응답 ---

/** SalesOrderSummary (SO-01 목록 행 = SO-04~08 응답) */
export function toSalesOrderSummaryDto(order: MockSalesOrder, user: MockUser) {
  const overdueDays = overdueDaysOf(order)
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    urgency: urgencyOf(order),
    branchWarehouseId: order.branchWarehouseId,
    branchWarehouseName: order.branchWarehouseName,
    requestedByUserId: order.requestedByUserId,
    requestedByName: order.requestedByName,
    requestedAt: order.requestedAt,
    desiredArrivalDate: order.desiredArrivalDate,
    overdue: overdueDays > 0,
    overdueDays,
    lineCount: order.lines.length,
    totalQuantity: order.lines.reduce((sum, line) => sum + line.quantity, 0),
    availableActions: availableActionsOf(order, user),
  }
}

/** SalesOrderDetail (API SO-03) */
export function toSalesOrderDetailDto(order: MockSalesOrder, user: MockUser) {
  return {
    ...toSalesOrderSummaryDto(order, user),
    shippingWarehouseId: order.shippingWarehouseId,
    shippingWarehouseName: order.shippingWarehouseName,
    requestMemo: order.requestMemo,
    approvedByUserId: order.approvedByUserId,
    approvedByName: order.approvedByName,
    approvedAt: order.approvedAt,
    arrivalDate: order.arrivalDate,
    arrivalMemo: order.arrivalMemo,
    receivedByUserId: order.receivedByUserId,
    receivedByName: order.receivedByName,
    receivedAt: order.receivedAt,
    version: order.version,
    lines: order.lines.map((line) => ({ ...line, lineAmount: line.quantity * line.unitPrice })),
    histories: order.histories,
  }
}
