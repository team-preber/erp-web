import { delay, type AnyHandler } from 'msw'
import { http } from 'msw/http'
import { mockItems } from '@/mocks/data/items'
import { mockMovements, mockStocks, type MockMovement } from '@/mocks/data/stocks'
import { findMockUserById } from '@/mocks/data/users'
import { findMockWarehouse } from '@/mocks/data/warehouses'
import { API_URL, errorResponse, getRequestUser, ok } from '@/mocks/mockUtils'
import { isBranchRole, ROLE } from '@/shared/auth/permissions'

// DA-04 지점 대시보드 현장 출고 내역, DA-05 부족 재고 (노션 API 명세서 v1.2, 2026-12-20)
// 창고는 토큰의 소속 지점으로 고정. 파라미터로 다른 창고를 고를 수 없다

const PERIODS = ['TODAY', 'LAST_7_DAYS'] as const
type Period = (typeof PERIODS)[number]

const REASONS = ['REPAIR', 'REPLACEMENT', 'INSPECTION', 'OTHER'] as const
type Reason = (typeof REASONS)[number]

const MAX_ROWS = 100
const RECENT_DAYS = 7
const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

// 일시 → 서울 날짜 "2026-12-20"
function toKstDate(value: string | number): string {
  return new Date(new Date(value).getTime() + KST_OFFSET_MS).toISOString().slice(0, 10)
}

// 오늘(서울)에서 days일 전 날짜
function kstDateBefore(days: number): string {
  return toKstDate(Date.now() - days * DAY_MS)
}

function isReason(value: string): value is Reason {
  return (REASONS as readonly string[]).includes(value)
}

// 공통 검사: 비로그인 401, 지점 역할 아님 403, 소속 창고 없음 404. 통과하면 소속 창고와 역할
function resolveBranchUser(request: Request) {
  const user = getRequestUser(request)
  if (!user) return errorResponse(401, 'UNAUTHORIZED', '로그인이 필요합니다')
  if (!isBranchRole(user.role)) {
    return errorResponse(403, 'ACCESS_DENIED', '지점 역할만 조회할 수 있습니다')
  }
  if (user.warehouseId === null) {
    return errorResponse(404, 'BRANCH_WAREHOUSE_NOT_FOUND', '소속 지점 창고가 없습니다')
  }
  return { warehouseId: user.warehouseId, role: user.role }
}

// 소속 지점의 현장 출고 이력 (서울 날짜 from 이상)
function findFieldOutbounds(warehouseId: number, from: string): MockMovement[] {
  return mockMovements
    .filter(
      (movement) =>
        movement.movementType === 'FIELD_OUTBOUND' &&
        movement.warehouseId === warehouseId &&
        toKstDate(movement.createdAt) >= from,
    )
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id,
    )
}

// 건수는 고유 작업번호 기준 (과거 목업의 작업번호 없는 이력은 행 하나를 한 건으로)
function workOrderKey(movement: MockMovement): string {
  return movement.referenceNumber ?? `movement-${movement.id}`
}

function countWorkOrders(movements: MockMovement[]): number {
  return new Set(movements.map(workOrderKey)).size
}

function sumQuantity(movements: MockMovement[]): number {
  return movements.reduce((total, movement) => total + Math.abs(movement.deltaQuantity), 0)
}

function toAmount(movement: MockMovement): number {
  return Math.abs(movement.deltaQuantity) * (movement.unitPrice ?? 0)
}

// 안전재고 대비 현재고 비율 (안전재고 0인 무재고는 0)
function stockRatio(quantity: number, safety: number): number {
  return safety > 0 ? quantity / safety : 0
}

export const dashboardHandlers: AnyHandler[] = [
  // API DA-04 지점 대시보드 현장 출고 내역
  http.get(`${API_URL}/dashboard/branch/field-outbounds`, async ({ request }) => {
    await delay()
    const branch = resolveBranchUser(request)
    if (branch instanceof Response) return branch

    const periodParam = new URL(request.url).searchParams.get('period') ?? 'TODAY'
    if (!(PERIODS as readonly string[]).includes(periodParam)) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', 'period는 TODAY 또는 LAST_7_DAYS입니다', [
        { field: 'period', message: 'TODAY 또는 LAST_7_DAYS' },
      ])
    }
    const period = periodParam as Period

    const today = kstDateBefore(0)
    const weekStart = kstDateBefore(RECENT_DAYS - 1)
    const weekRows = findFieldOutbounds(branch.warehouseId, weekStart)
    const todayRows = weekRows.filter((movement) => toKstDate(movement.createdAt) === today)
    const rows = period === 'TODAY' ? todayRows : weekRows

    // 금액은 지점 매니저만 (BRANCH_STAFF는 null)
    const canSeeAmount = branch.role === ROLE.BRANCH_MANAGER

    // 사유별 건수: 사유는 제출(작업번호) 단위로 하나
    const reasonCounts = Object.fromEntries(REASONS.map((reason) => [reason, 0])) as Record<
      Reason,
      number
    >
    const reasonByWorkOrder = new Map<string, string>()
    rows.forEach((movement) => reasonByWorkOrder.set(workOrderKey(movement), movement.reason))
    reasonByWorkOrder.forEach((reason) => {
      if (isReason(reason)) reasonCounts[reason] += 1
    })

    return ok({
      period,
      startDate: period === 'TODAY' ? today : weekStart,
      endDate: today,
      kpi: {
        todayWorkOrderCount: countWorkOrders(todayRows),
        todayTotalQuantity: sumQuantity(todayRows),
        last7DaysWorkOrderCount: countWorkOrders(weekRows),
      },
      summary: {
        workOrderCount: countWorkOrders(rows),
        totalQuantity: sumQuantity(rows),
        reasonCounts,
        totalAmount: canSeeAmount
          ? rows.reduce((total, movement) => total + toAmount(movement), 0)
          : null,
      },
      movements: rows.slice(0, MAX_ROWS).map((movement) => {
        const item = mockItems.find((candidate) => candidate.id === movement.itemId)
        const actor = findMockUserById(movement.actorUserId)
        return {
          movementId: movement.id,
          createdAt: new Date(movement.createdAt).toISOString(),
          itemId: movement.itemId,
          itemSku: item?.sku ?? '',
          itemName: item?.name ?? null,
          unit: item?.unit ?? null,
          quantity: Math.abs(movement.deltaQuantity),
          reason: movement.reason,
          memo: movement.memo,
          workOrderNumber: movement.referenceNumber ?? '',
          actorUserId: movement.actorUserId,
          actorEmployeeNumber: actor?.employeeNumber ?? '',
          actorName: actor?.name ?? '',
          amount: canSeeAmount ? toAmount(movement) : null,
        }
      }),
      hasMore: rows.length > MAX_ROWS,
    })
  }),

  // API DA-05 지점 대시보드 부족 재고 (페이징 없음)
  // 부족 재고 = 안전재고 미만 + 무재고 (2026-12-20 회의 결론). lowStockCount도 무재고 포함
  http.get(`${API_URL}/dashboard/branch/low-stocks`, async ({ request }) => {
    await delay()
    const branch = resolveBranchUser(request)
    if (branch instanceof Response) return branch

    const { warehouseId } = branch
    // 비활성 창고면 빈 결과
    if (!findMockWarehouse(warehouseId)?.active) {
      return ok({ lowStockCount: 0, outOfStockCount: 0, items: [] })
    }

    const weekStart = kstDateBefore(RECENT_DAYS - 1)
    const weekRows = findFieldOutbounds(warehouseId, weekStart)

    const items = mockStocks
      .filter((stock) => stock.warehouseId === warehouseId)
      .flatMap((stock) => {
        const item = mockItems.find((candidate) => candidate.id === stock.itemId)
        if (!item) return []
        if (stock.quantity > 0 && stock.quantity >= item.safetyQuantity) return []
        return [{ stock, item }]
      })
      // 무재고 먼저, 그다음 안전재고 대비 현재고 비율이 낮은 순 (IV-01 부족 우선 정렬)
      .sort(
        (a, b) =>
          Number(a.stock.quantity > 0) - Number(b.stock.quantity > 0) ||
          stockRatio(a.stock.quantity, a.item.safetyQuantity) -
            stockRatio(b.stock.quantity, b.item.safetyQuantity) ||
          a.item.sku.localeCompare(b.item.sku),
      )
      .map(({ stock, item }) => ({
        stockId: stock.id,
        itemId: item.id,
        itemSku: item.sku,
        itemName: item.name,
        unit: item.unit,
        currentQuantity: stock.quantity,
        safetyQuantity: item.safetyQuantity,
        status: stock.quantity === 0 ? 'OUT_OF_STOCK' : 'LOW',
        last7DaysOutboundQuantity: sumQuantity(
          weekRows.filter((movement) => movement.stockId === stock.id),
        ),
      }))

    return ok({
      lowStockCount: items.length,
      outOfStockCount: items.filter((item) => item.status === 'OUT_OF_STOCK').length,
      items,
    })
  }),
]
