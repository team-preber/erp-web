import { delay, type AnyHandler } from 'msw'
import { http } from 'msw/http'
import { isBranchRole } from '@/shared/auth/permissions'
import { mockItems } from '@/mocks/data/items'
import {
  addDays,
  isOverdue as isPurchaseOrderOverdue,
  mockPurchaseOrders,
  todayKst,
} from '@/mocks/data/purchaseOrders'
import { mockSalesOrders, overdueDaysOf, toKstDate } from '@/mocks/data/salesOrders'
import { mockMovements, mockStocks } from '@/mocks/data/stocks'
import type { MockUser } from '@/mocks/data/users'
import { findMockWarehouse } from '@/mocks/data/warehouses'
import { API_URL, errorResponse, getRequestUser, ok } from '@/mocks/mockUtils'

const ACTIVITY_DAYS = 7
const PENDING_DEFAULT_SIZE = 10
const PENDING_MAX_SIZE = 50
const PENDING_TYPES = ['REQUESTED', 'OVERDUE'] as const

// 본사 역할만. 지점은 403
function authorizeHq(request: Request): MockUser | Response {
  const user = getRequestUser(request)
  if (!user) return errorResponse(401, 'UNAUTHORIZED', '인증이 필요합니다.')
  if (isBranchRole(user.role)) return errorResponse(403, 'ACCESS_DENIED', '권한이 없습니다')
  return user
}

function stockStatus(quantity: number, safety: number): 'OUT_OF_STOCK' | 'LOW' | 'OTHER' {
  if (quantity === 0) return 'OUT_OF_STOCK'
  if (quantity < safety) return 'LOW'
  return 'OTHER'
}

// 오늘 포함 최근 7일 (오래된 날부터)
function recentDates(): string[] {
  const today = todayKst()
  return Array.from({ length: ACTIVITY_DAYS }, (_, index) =>
    addDays(today, index - (ACTIVITY_DAYS - 1)),
  )
}

function isPendingType(value: string): value is (typeof PENDING_TYPES)[number] {
  return PENDING_TYPES.some((type) => type === value)
}

export const hqDashboardHandlers: AnyHandler[] = [
  // API DA-01 본사 대시보드 KPI (전사 활성 창고 재고 행 기준, PO,SO는 기간 제한 없이)
  http.get(`${API_URL}/dashboard/overview`, async ({ request }) => {
    await delay()
    const user = authorizeHq(request)
    if (user instanceof Response) return user

    const rows = mockStocks.flatMap((stock) => {
      const item = mockItems.find((candidate) => candidate.id === stock.itemId)
      const warehouse = findMockWarehouse(stock.warehouseId)
      if (!item || !warehouse?.active) return []
      return [{ stock, status: stockStatus(stock.quantity, item.safetyQuantity) }]
    })
    const stockIds = new Set(rows.map((row) => row.stock.id))
    const recentFrom = addDays(todayKst(), -(ACTIVITY_DAYS - 1))
    const salesOrders = mockSalesOrders

    return ok({
      totalSkuCount: mockItems.filter((item) => item.active).length,
      // 부족 재고는 무재고 포함 (12-20 회의)
      lowStockCount: rows.filter((row) => row.status !== 'OTHER').length,
      outOfStockCount: rows.filter((row) => row.status === 'OUT_OF_STOCK').length,
      recentAdjustmentCount: mockMovements.filter(
        (movement) =>
          movement.movementType === 'ADJUST' &&
          stockIds.has(movement.stockId) &&
          toKstDate(movement.createdAt) >= recentFrom,
      ).length,
      poDraftCount: mockPurchaseOrders.filter((order) => order.status === 'DRAFT').length,
      // 처리 중은 이전 상태에 합쳐 센다
      poConfirmedCount: mockPurchaseOrders.filter(
        (order) => order.status === 'CONFIRMED' || order.status === 'RECEIVING',
      ).length,
      poOverdueCount: mockPurchaseOrders.filter(isPurchaseOrderOverdue).length,
      soRequestedCount: salesOrders.filter(
        (order) => order.status === 'REQUESTED' || order.status === 'APPROVING',
      ).length,
      soApprovedCount: salesOrders.filter(
        (order) => order.status === 'APPROVED' || order.status === 'RECEIVING',
      ).length,
      soOverdueCount: salesOrders.filter(
        (order) => order.status === 'APPROVED' && overdueDaysOf(order) > 0,
      ).length,
    })
  }),

  // API DA-03 최근 7일 입출고 주문 건수 (활성 권역 창고, 주문 기준)
  http.get(`${API_URL}/dashboard/charts/recent-activity`, async ({ request }) => {
    await delay()
    const user = authorizeHq(request)
    if (user instanceof Response) return user

    const countOrders = (
      date: string,
      movementType: 'INBOUND' | 'OUTBOUND',
      referenceType: 'PURCHASE_ORDER' | 'SALES_ORDER',
    ) =>
      new Set(
        mockMovements
          .filter((movement) => {
            const warehouse = findMockWarehouse(movement.warehouseId)
            return (
              warehouse?.type === 'HQ' &&
              warehouse.active &&
              movement.movementType === movementType &&
              movement.referenceType === referenceType &&
              movement.referenceId !== null &&
              toKstDate(movement.createdAt) === date
            )
          })
          .map((movement) => movement.referenceId),
      ).size

    const days = recentDates().map((date) => ({
      date,
      inboundCount: countOrders(date, 'INBOUND', 'PURCHASE_ORDER'),
      outboundCount: countOrders(date, 'OUTBOUND', 'SALES_ORDER'),
    }))
    return ok({
      days,
      totals: {
        inboundCount: days.reduce((sum, day) => sum + day.inboundCount, 0),
        outboundCount: days.reduce((sum, day) => sum + day.outboundCount, 0),
      },
    })
  }),

  // API DA-02 처리 대기 발주 (페이지 조회). /sales-orders/:id 보다 먼저 등록해야 한다
  http.get(`${API_URL}/sales-orders/pending`, async ({ request }) => {
    await delay()
    const user = authorizeHq(request)
    if (user instanceof Response) return user
    const params = new URL(request.url).searchParams
    const type = params.get('type') ?? 'REQUESTED'
    if (!isPendingType(type)) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '조회 유형이 올바르지 않습니다')
    }
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? PENDING_DEFAULT_SIZE)
    if (
      !Number.isInteger(page) ||
      page < 0 ||
      !Number.isInteger(size) ||
      size < 1 ||
      size > PENDING_MAX_SIZE
    ) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '페이지 조건이 올바르지 않습니다')
    }

    const byRequestedAt = (a: { requestedAt: string; id: number }, b: typeof a) =>
      a.requestedAt.localeCompare(b.requestedAt) || a.id - b.id
    const orders =
      type === 'REQUESTED'
        ? mockSalesOrders.filter((order) => order.status === 'REQUESTED').sort(byRequestedAt)
        : mockSalesOrders
            .filter((order) => order.status === 'APPROVED' && overdueDaysOf(order) > 0)
            .sort(
              (a, b) =>
                a.desiredArrivalDate.localeCompare(b.desiredArrivalDate) || byRequestedAt(a, b),
            )
    const totalPages = Math.ceil(orders.length / size)
    return ok({
      content: orders.slice(page * size, (page + 1) * size).map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        branchName: order.branchWarehouseName,
        status: order.status,
        requestedAt: order.requestedAt,
        desiredArrivalDate: order.desiredArrivalDate,
      })),
      page,
      size,
      totalElements: orders.length,
      totalPages,
      hasNext: page + 1 < totalPages,
    })
  }),
]
