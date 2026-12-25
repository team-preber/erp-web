import { mockItems } from '@/mocks/data/items'
import { mockMovements, mockStocks } from '@/mocks/data/stocks'
import { findMockUserById } from '@/mocks/data/users'
import { findMockVendor, mockVendors } from '@/mocks/data/vendors'
import { findMockWarehouse } from '@/mocks/data/warehouses'

export type MockPurchaseOrderStatus = 'DRAFT' | 'CONFIRMED' | 'RECEIVING' | 'RECEIVED' | 'CANCELED'

export type MockPurchaseOrderLine = {
  lineNumber: number
  itemId: number
  // 등록 시 스냅샷
  itemSku: string
  itemName: string
  unit: string
  quantity: number
  unitPrice: number
}

export type MockPurchaseOrder = {
  id: number
  orderNumber: string
  vendorId: number
  warehouseId: number
  status: MockPurchaseOrderStatus
  expectedArrivalDate: string
  memo: string | null
  lines: MockPurchaseOrderLine[]
  createdAt: string
  createdByUserId: number
  confirmedAt: string | null
  confirmedByUserId: number | null
  receivedAt: string | null
  receivedByUserId: number | null
  receiptDate: string | null
  receiptMemo: string | null
  canceledAt: string | null
  canceledByUserId: number | null
  cancelReason: string | null
  // 상세에서 재고 조회(INT-07) 실패를 흉내 낸다
  isStockUnavailable?: boolean
  // 비동기 입고의 접수(RECEIVING), 거절(CONFIRMED) 이력
  receiptEvents?: { status: 'RECEIVING' | 'CONFIRMED'; at: string; userId: number }[]
  // 마지막 입고 거절 사유 (다시 접수하면 null)
  receiptFailureReason?: string | null
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

// 오늘(KST) "2026-12-14"
export function todayKst(): string {
  return new Date(Date.now() + KST_OFFSET_MS).toISOString().slice(0, 10)
}

// 날짜에 days일을 더한다 ("2026-12-14", -3 → "2026-12-11")
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

function kstDateTime(date: string, time: string): string {
  return `${date}T${time}+09:00`
}

export function toOrderNumber(id: number): string {
  return `PO-2026-${String(id).padStart(4, '0')}`
}

// 구매 단가는 마스터 단가의 85% (100원 단위)
function purchasePrice(itemId: number): number {
  const item = mockItems.find((candidate) => candidate.id === itemId)
  return Math.round(((item?.unitPrice ?? 0) * 0.85) / 100) * 100
}

function toLine(itemId: number, quantity: number, index: number): MockPurchaseOrderLine {
  const item = mockItems.find((candidate) => candidate.id === itemId)
  return {
    lineNumber: index + 1,
    itemId,
    itemSku: item?.sku ?? 'unknown',
    itemName: item?.name ?? 'unknown',
    unit: item?.unit ?? 'EA',
    quantity,
    unitPrice: purchasePrice(itemId),
  }
}

// 처리자 (mocks/data/users의 id)
const ACTOR = { HQ_MANAGER: 2, HQ_STAFF: 3 } as const
const ACTIVE_VENDOR_IDS = mockVendors.filter((vendor) => vendor.active).map((vendor) => vendor.id)
const INACTIVE_VENDOR_ID = mockVendors.find((vendor) => !vendor.active)?.id ?? 1

// 입고 완료 주문: 재고 이력의 발주 입고(PURCHASE_ORDER)를 주문 번호별로 모은다 (재고 이력 링크와 같은 PK)
function buildReceivedOrders(): MockPurchaseOrder[] {
  const byId = new Map<number, (typeof mockMovements)[number][]>()
  mockMovements
    .filter((movement) => movement.referenceType === 'PURCHASE_ORDER')
    .forEach((movement) => {
      const id = movement.referenceId ?? 0
      byId.set(id, [...(byId.get(id) ?? []), movement])
    })
  return [...byId].map(([id, movements]) => {
    const first = movements[0]
    const receivedAt = first?.createdAt ?? kstDateTime(todayKst(), '10:00:00')
    const receiptDate = receivedAt.slice(0, 10)
    const createdDate = addDays(receiptDate, -(5 + (id % 6)))
    // 일곱 번째마다 지금은 거래 중단된 공급사 주문 (과거 이력 조회용)
    const vendorId =
      id % 7 === 0 ? INACTIVE_VENDOR_ID : (ACTIVE_VENDOR_IDS[id % ACTIVE_VENDOR_IDS.length] ?? 1)
    return {
      id,
      orderNumber: toOrderNumber(id),
      vendorId,
      warehouseId: first?.warehouseId ?? 1,
      status: 'RECEIVED',
      // 대부분 예정일 당일, 셋에 하나는 하루 늦게 도착
      expectedArrivalDate: id % 3 === 0 ? addDays(receiptDate, -1) : receiptDate,
      memo: id % 4 === 0 ? '정기 발주분' : null,
      lines: movements.map((movement, index) =>
        toLine(movement.itemId, movement.deltaQuantity, index),
      ),
      createdAt: kstDateTime(createdDate, '09:20:00'),
      createdByUserId: ACTOR.HQ_STAFF,
      confirmedAt: kstDateTime(createdDate, '11:05:00'),
      confirmedByUserId: ACTOR.HQ_MANAGER,
      receivedAt,
      receivedByUserId: ACTOR.HQ_STAFF,
      receiptDate,
      receiptMemo: id % 5 === 0 ? '외박스 일부 찌그러짐, 내용물 이상 없음' : null,
      canceledAt: null,
      canceledByUserId: null,
      cancelReason: null,
    }
  })
}

// 진행 중,취소 주문 [상태, 등록 며칠 전, 예정일(오늘 기준 +일), 창고 id, 공급사 id, 품목 [sku, 수량][], 메모]
type OpenSeed = [
  MockPurchaseOrderStatus,
  number,
  number,
  number,
  number,
  [string, number][],
  string?,
]
const OPEN_SEEDS: OpenSeed[] = [
  // 지연 (확정, 예정일 지남)
  [
    'CONFIRMED',
    120,
    -100,
    2,
    3,
    [
      ['AIR-FLT-002', 120],
      ['CAB-FLT-003', 80],
    ],
    '상반기 필터 보충분',
  ],
  [
    'CONFIRMED',
    20,
    -3,
    1,
    3,
    [
      ['AIR-FLT-002', 150],
      ['CAB-FLT-003', 100],
      ['FUEL-FLT-004', 50],
    ],
  ],
  [
    'CONFIRMED',
    12,
    -1,
    4,
    4,
    [
      ['BAT-12V-60', 30],
      ['RLY-12V-30A-01', 120],
    ],
  ],
  // 입고 대기
  [
    'CONFIRMED',
    6,
    0,
    1,
    1,
    [
      ['ENG-OIL-5W30-1L', 200],
      ['OIL-FLT-001', 300],
    ],
  ],
  [
    'CONFIRMED',
    5,
    2,
    3,
    2,
    [
      ['BRK-PAD-FR-001', 40],
      ['BRK-DSC-FR-001', 20],
    ],
  ],
  [
    'CONFIRMED',
    4,
    5,
    5,
    5,
    [
      ['TIR-205-55-16', 30],
      ['TIR-225-45-17', 20],
    ],
  ],
  [
    'CONFIRMED',
    3,
    12,
    2,
    7,
    [
      ['SHK-ABS-FR-11', 16],
      ['SHK-ABS-RR-11', 16],
      ['SPR-COL-FR-01', 10],
    ],
  ],
  // 확정 대기
  [
    'DRAFT',
    2,
    7,
    1,
    2,
    [
      ['BRK-PAD-RR-001', 30],
      ['BRK-FLU-DOT4-1L', 60],
    ],
    '타이어 랙 공간 확보 후 확정 예정',
  ],
  [
    'DRAFT',
    1,
    10,
    4,
    8,
    [
      ['OIL-FLT-001', 200],
      ['AIR-FLT-002', 100],
    ],
  ],
  [
    'DRAFT',
    0,
    14,
    5,
    4,
    [
      ['WPR-BLD-20', 70],
      ['WPR-BLD-24', 50],
    ],
  ],
  // 취소
  ['CANCELED', 30, -20, 1, 5, [['TIR-205-55-16', 40]]],
  [
    'CANCELED',
    9,
    3,
    3,
    1,
    [
      ['ENG-OIL-0W20-4L', 40],
      ['MIS-OIL-ATF-4L', 20],
    ],
  ],
]

function buildOpenOrders(firstId: number): MockPurchaseOrder[] {
  const today = todayKst()
  return OPEN_SEEDS.map(
    ([status, daysAgo, etaOffset, warehouseId, vendorId, seeds, memo], index) => {
      const id = firstId + index
      const createdDate = addDays(today, -daysAgo)
      const isConfirmed = status === 'CONFIRMED'
      const isCanceled = status === 'CANCELED'
      return {
        id,
        orderNumber: toOrderNumber(id),
        vendorId,
        warehouseId,
        status,
        expectedArrivalDate: addDays(today, etaOffset),
        memo: memo ?? null,
        lines: seeds.map(([sku, quantity], lineIndex) =>
          toLine(mockItems.find((item) => item.sku === sku)?.id ?? 0, quantity, lineIndex),
        ),
        createdAt: kstDateTime(createdDate, '10:10:00'),
        createdByUserId: ACTOR.HQ_STAFF,
        confirmedAt: isConfirmed ? kstDateTime(createdDate, '14:30:00') : null,
        confirmedByUserId: isConfirmed ? ACTOR.HQ_MANAGER : null,
        receivedAt: null,
        receivedByUserId: null,
        receiptDate: null,
        receiptMemo: null,
        canceledAt: isCanceled ? kstDateTime(addDays(createdDate, 1), '09:30:00') : null,
        canceledByUserId: isCanceled ? ACTOR.HQ_MANAGER : null,
        cancelReason: isCanceled ? '공급사 납기 변경으로 발주 취소' : null,
        // 가장 오래된 지연 주문은 재고 조회 실패 예시
        isStockUnavailable: index === 0,
      }
    },
  )
}

const receivedOrders = buildReceivedOrders()

// 새로고침하면 처음 상태로 돌아간다
export const mockPurchaseOrders: MockPurchaseOrder[] = [
  ...receivedOrders,
  ...buildOpenOrders(receivedOrders.length + 1),
]

export function isOverdue(order: MockPurchaseOrder): boolean {
  return order.status === 'CONFIRMED' && order.expectedArrivalDate < todayKst()
}

function lineTotals(order: MockPurchaseOrder) {
  const units = new Set(order.lines.map((line) => line.unit))
  return {
    // 단위가 섞이면 총 수량 null
    totalQuantity:
      units.size > 1 ? null : order.lines.reduce((sum, line) => sum + line.quantity, 0),
    totalAmount: order.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0),
  }
}

// PurchaseOrderSummary (공급사,창고명은 현재 표시명)
export function toPurchaseOrderSummaryDto(order: MockPurchaseOrder) {
  const vendor = findMockVendor(order.vendorId)
  const warehouse = findMockWarehouse(order.warehouseId)
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    vendorId: order.vendorId,
    vendorCode: vendor?.code ?? 'unknown',
    vendorName: vendor?.name ?? 'unknown',
    warehouseId: order.warehouseId,
    warehouseCode: warehouse?.code ?? 'unknown',
    warehouseName: warehouse?.name ?? 'unknown',
    status: order.status,
    expectedArrivalDate: order.expectedArrivalDate,
    lineCount: order.lines.length,
    ...lineTotals(order),
    overdue: isOverdue(order),
    createdAt: order.createdAt,
  }
}

export function nowKst(): string {
  return `${new Date(Date.now() + KST_OFFSET_MS).toISOString().slice(0, 19)}+09:00`
}

export function findMockPurchaseOrder(id: number): MockPurchaseOrder | undefined {
  return mockPurchaseOrders.find((order) => order.id === id)
}

// 작업자 이름,역할 (실서버는 기록 시 스냅샷)
function toActor(userId: number | null) {
  const user = userId === null ? undefined : findMockUserById(userId)
  return { userId, name: user?.name ?? null, role: user?.role ?? null }
}

// 상태가 바뀔 때만 한 건씩 남는다. 최신순 (입고 접수, 거절 이력은 시간 순서대로 끼운다)
function toHistories(order: MockPurchaseOrder) {
  const entries: [MockPurchaseOrderStatus, string | null, number | null][] = [
    ['DRAFT', order.createdAt, order.createdByUserId],
    ['CONFIRMED', order.confirmedAt, order.confirmedByUserId],
    ...(order.receiptEvents ?? []).map((event): [MockPurchaseOrderStatus, string, number] => [
      event.status,
      event.at,
      event.userId,
    ]),
    ['RECEIVED', order.receivedAt, order.receivedByUserId],
    ['CANCELED', order.canceledAt, order.canceledByUserId],
  ]
  return entries
    .filter(([, at]) => at !== null)
    .map((entry, position) => ({ entry, position }))
    .sort((a, b) => (a.entry[1] ?? '').localeCompare(b.entry[1] ?? '') || a.position - b.position)
    .map(({ entry: [newStatus, at, userId] }, index) => {
      const actor = toActor(userId)
      return {
        id: order.id * 10 + index,
        newStatus,
        actorUserId: userId ?? 0,
        actorName: actor.name ?? 'unknown',
        actorRole: actor.role ?? 'HQ_STAFF',
        createdAt: at ?? '',
      }
    })
    .reverse()
}

// 입고 접수(202) 응답: 실서버처럼 창고명, 현재고를 비우고 재고 조회 불가로 준다
export function toPurchaseOrderAcceptedDto(order: MockPurchaseOrder) {
  const dto = toPurchaseOrderDetailDto(order)
  return {
    ...dto,
    warehouseName: null,
    lines: dto.lines.map((line) => ({ ...line, currentQuantity: null })),
    stockUnavailable: true,
  }
}

// PurchaseOrderDetail. 현재고는 조회 시점의 납품 창고 재고 (재고 행이 없으면 0)
export function toPurchaseOrderDetailDto(order: MockPurchaseOrder) {
  const createdBy = toActor(order.createdByUserId)
  const confirmedBy = toActor(order.confirmedByUserId)
  const receivedBy = toActor(order.receivedByUserId)
  const canceledBy = toActor(order.canceledByUserId)
  const histories = toHistories(order)
  return {
    ...toPurchaseOrderSummaryDto(order),
    updatedAt: histories[0]?.createdAt ?? order.createdAt,
    memo: order.memo,
    createdByUserId: order.createdByUserId,
    createdByName: createdBy.name,
    createdByRole: createdBy.role,
    confirmedByUserId: confirmedBy.userId,
    confirmedByName: confirmedBy.name,
    confirmedByRole: confirmedBy.role,
    receivedByUserId: receivedBy.userId,
    receivedByName: receivedBy.name,
    receivedByRole: receivedBy.role,
    canceledByUserId: canceledBy.userId,
    canceledByName: canceledBy.name,
    canceledByRole: canceledBy.role,
    confirmedAt: order.confirmedAt,
    receivedAt: order.receivedAt,
    canceledAt: order.canceledAt,
    receiptDate: order.receiptDate,
    receiptMemo: order.receiptMemo,
    receiptFailureReason: order.receiptFailureReason ?? null,
    cancelReason: order.cancelReason,
    lines: order.lines.map((line) => ({
      lineNumber: line.lineNumber,
      itemSku: line.itemSku,
      itemName: line.itemName,
      unit: line.unit,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      lineAmount: line.quantity * line.unitPrice,
      currentQuantity: order.isStockUnavailable
        ? null
        : (mockStocks.find(
            (stock) => stock.itemId === line.itemId && stock.warehouseId === order.warehouseId,
          )?.quantity ?? 0),
    })),
    histories,
    stockUnavailable: order.isStockUnavailable ?? false,
  }
}
