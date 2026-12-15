import { delay, type AnyHandler } from 'msw'
import { http } from 'msw/http'
import { findMockCategory, mockItems } from '@/mocks/data/items'
import {
  addDays,
  findMockPurchaseOrder,
  isOverdue,
  mockPurchaseOrders,
  nowKst,
  todayKst,
  toPurchaseOrderDetailDto,
  toOrderNumber,
  toPurchaseOrderSummaryDto,
  type MockPurchaseOrder,
  type MockPurchaseOrderStatus,
} from '@/mocks/data/purchaseOrders'
import { mockMovements, mockStocks } from '@/mocks/data/stocks'
import { findMockVendor } from '@/mocks/data/vendors'
import { findMockWarehouse } from '@/mocks/data/warehouses'
import { API_URL, errorResponse, getRequestUser, ok } from '@/mocks/mockUtils'
import { isBranchRole, ROLE } from '@/shared/auth/permissions'

const STATUSES: readonly MockPurchaseOrderStatus[] = ['DRAFT', 'CONFIRMED', 'RECEIVED', 'CANCELED']
const DEFAULT_STATUSES: readonly MockPurchaseOrderStatus[] = ['DRAFT', 'CONFIRMED', 'RECEIVED']
const SORTABLE_FIELDS = [
  'orderNumber',
  'vendorName',
  'createdAt',
  'expectedArrivalDate',
  'lineCount',
  'totalQuantity',
  'totalAmount',
  'status',
] as const
type SortField = (typeof SORTABLE_FIELDS)[number]
type SummaryDto = ReturnType<typeof toPurchaseOrderSummaryDto>
// 주문 번호 단독 조회 여부를 가르는 검색 조건 (페이지,정렬 제외)
const FILTER_KEYS = ['keyword', 'status', 'vendorId', 'warehouseId', 'from', 'to', 'overdue']
const PAGE_SIZES = [10, 20, 50]
const DEFAULT_DAYS = 90
const MAX_DAYS = 365
const DAY_MS = 24 * 60 * 60 * 1000
const MEMO_MAX_LENGTH = 500

function isStatus(value: string): value is MockPurchaseOrderStatus {
  return STATUSES.some((status) => status === value)
}

function isSortField(value: string): value is SortField {
  return SORTABLE_FIELDS.some((field) => field === value)
}

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

// 등록일 기간: 둘 다 생략하면 오늘 포함 90일, 하나만 주면 400, 역전,365일 초과 400
function parseRange(params: URLSearchParams) {
  const from = params.get('from')
  const to = params.get('to')
  if (from === null && to === null) {
    const today = todayKst()
    return { from: addDays(today, -(DEFAULT_DAYS - 1)), to: today }
  }
  if (from === null || to === null || !isDate(from) || !isDate(to)) return null
  const days = (Date.parse(to) - Date.parse(from)) / DAY_MS + 1
  if (days < 1 || days > MAX_DAYS) return null
  return { from, to }
}

function inRange(order: MockPurchaseOrder, range: { from: string; to: string }): boolean {
  const day = order.createdAt.slice(0, 10)
  return day >= range.from && day <= range.to
}

function matchesId(value: string | null, id: number): boolean {
  return value === null || value === '' || Number(value) === id
}

// NULL은 방향과 관계없이 마지막, 동률은 id DESC
function compareOrders(field: SortField, direction: 'asc' | 'desc') {
  const sign = direction === 'asc' ? 1 : -1
  return (a: SummaryDto, b: SummaryDto): number => {
    const byId = b.id - a.id
    switch (field) {
      case 'orderNumber':
        return sign * a.orderNumber.localeCompare(b.orderNumber) || byId
      case 'vendorName':
        return sign * a.vendorName.localeCompare(b.vendorName, 'ko') || byId
      case 'createdAt':
        return sign * a.createdAt.localeCompare(b.createdAt) || byId
      case 'expectedArrivalDate':
        return sign * a.expectedArrivalDate.localeCompare(b.expectedArrivalDate) || byId
      case 'lineCount':
        return sign * (a.lineCount - b.lineCount) || byId
      case 'totalQuantity':
        if (a.totalQuantity === null || b.totalQuantity === null) {
          return (a.totalQuantity === null ? 1 : 0) - (b.totalQuantity === null ? 1 : 0) || byId
        }
        return sign * (a.totalQuantity - b.totalQuantity) || byId
      case 'totalAmount':
        return sign * (a.totalAmount - b.totalAmount) || byId
      case 'status':
        return sign * (STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status)) || byId
    }
  }
}

export const purchaseOrderHandlers: AnyHandler[] = [
  // 구매 주문 KPI (상태,overdue,페이지,정렬과 무관하게 집계)
  http.get(`${API_URL}/purchase-orders/overview`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (isBranchRole(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const params = new URL(request.url).searchParams
    const range = parseRange(params)
    if (!range) return errorResponse(400, 'INVALID_DATE_RANGE', '조회 기간이 올바르지 않습니다')

    const orders = mockPurchaseOrders.filter(
      (order) =>
        matchesId(params.get('vendorId'), order.vendorId) &&
        matchesId(params.get('warehouseId'), order.warehouseId) &&
        inRange(order, range),
    )
    return ok({
      totalCount: orders.filter((order) => order.status !== 'CANCELED').length,
      draftCount: orders.filter((order) => order.status === 'DRAFT').length,
      confirmedCount: orders.filter((order) => order.status === 'CONFIRMED').length,
      overdueCount: orders.filter(isOverdue).length,
    })
  }),

  // 구매 주문 부품 선택 목록 (납품 창고 기준 현재고, 부족 순 정렬)
  http.get(`${API_URL}/purchase-orders/item-options`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (isBranchRole(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const params = new URL(request.url).searchParams
    const warehouse = findMockWarehouse(Number(params.get('warehouseId')))
    if (!warehouse || warehouse.type !== 'HQ' || !warehouse.active) {
      return errorResponse(400, 'INVALID_WAREHOUSE', '활성 권역 창고를 선택해 주세요')
    }
    const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
    const rootCategoryId = Number(params.get('rootCategoryId') ?? 0)
    const categoryId = Number(params.get('categoryId') ?? 0)
    const shortageOnly = params.get('shortageOnly') === 'true'
    const direction = (params.get('sort') ?? 'stockRatio,asc').split(',')[1] === 'desc' ? -1 : 1
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? 20)

    // 검색,분류 조건에 맞는 활성 부품 + 선택 창고 현재고 (재고 행이 없으면 0)
    const matched = mockItems
      .filter((item) => item.active)
      .filter((item) => {
        const category = findMockCategory(item.categoryId)
        const rootId = category?.parentCategoryId ?? item.categoryId
        return (
          (!keyword ||
            item.name.toLowerCase().includes(keyword) ||
            item.sku.toLowerCase().includes(keyword)) &&
          (!rootCategoryId || rootId === rootCategoryId) &&
          (!categoryId || item.categoryId === categoryId)
        )
      })
      .map((item) => {
        const category = findMockCategory(item.categoryId)
        const parent =
          category?.parentCategoryId == null
            ? undefined
            : findMockCategory(category.parentCategoryId)
        const currentQuantity =
          mockStocks.find((stock) => stock.itemId === item.id && stock.warehouseId === warehouse.id)
            ?.quantity ?? 0
        return {
          itemId: item.id,
          sku: item.sku,
          name: item.name,
          categoryId: item.categoryId,
          categoryPath: [parent?.name, category?.name].filter((name): name is string =>
            Boolean(name),
          ),
          unit: item.unit,
          currentQuantity,
          safetyQuantity: item.safetyQuantity,
          shortage: currentQuantity < item.safetyQuantity,
          unitPrice: item.unitPrice,
        }
      })
    // 현재고/안전재고 비율 정렬. 안전재고 0은 항상 마지막, 동률은 itemId ASC
    const sorted = matched
      .filter((option) => !shortageOnly || option.shortage)
      .sort((a, b) => {
        if (a.safetyQuantity === 0 || b.safetyQuantity === 0) {
          return (
            (a.safetyQuantity === 0 ? 1 : 0) - (b.safetyQuantity === 0 ? 1 : 0) ||
            a.itemId - b.itemId
          )
        }
        const ratio = a.currentQuantity / a.safetyQuantity - b.currentQuantity / b.safetyQuantity
        return direction * ratio || a.itemId - b.itemId
      })
    const totalPages = Math.ceil(sorted.length / size)
    return ok({
      content: sorted.slice(page * size, page * size + size),
      matchedCount: matched.length,
      shortageCount: matched.filter((option) => option.shortage).length,
      page,
      size,
      totalElements: sorted.length,
      totalPages,
      hasNext: page + 1 < totalPages,
    })
  }),

  // 구매 주문 등록 (항상 DRAFT로 등록, 확정은 상세에서)
  http.post(`${API_URL}/purchase-orders`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (isBranchRole(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const body = (await request.json()) as {
      vendorId?: number
      warehouseId?: number
      expectedArrivalDate?: string
      memo?: string | null
      lines?: { itemId?: number; quantity?: number; unitPrice?: number }[]
      confirm?: boolean
    }
    // 등록과 동시에 확정은 받지 않는다 (DRAFT를 거쳐야 CONFIRMED)
    if (body.confirm === true) {
      return errorResponse(400, 'CONFIRM_NOT_ALLOWED', '등록과 동시에 확정할 수 없습니다')
    }
    const vendor = findMockVendor(body.vendorId ?? 0)
    if (!vendor) return errorResponse(404, 'VENDOR_NOT_FOUND', '공급사를 찾을 수 없습니다')
    if (!vendor.active) {
      return errorResponse(400, 'INACTIVE_VENDOR', '거래 중단된 공급사입니다', [
        { field: 'vendorId', message: '거래 중단된 공급사입니다' },
      ])
    }
    const warehouse = findMockWarehouse(body.warehouseId ?? 0)
    if (!warehouse) return errorResponse(404, 'WAREHOUSE_NOT_FOUND', '창고를 찾을 수 없습니다')
    if (warehouse.type !== 'HQ' || !warehouse.active) {
      return errorResponse(400, 'INVALID_WAREHOUSE', '활성 권역 창고만 선택할 수 있습니다', [
        { field: 'warehouseId', message: '활성 권역 창고만 선택할 수 있습니다' },
      ])
    }
    const today = todayKst()
    const eta = body.expectedArrivalDate ?? ''
    if (!/^\d{4}-\d{2}-\d{2}$/.test(eta) || eta < today || eta > addDays(today, 365)) {
      return errorResponse(
        400,
        'INVALID_EXPECTED_ARRIVAL_DATE',
        '도착 희망일이 올바르지 않습니다',
        [{ field: 'expectedArrivalDate', message: '도착 희망일은 오늘부터 1년 이내로 선택하세요' }],
      )
    }
    const memo = body.memo?.trim() || null
    if (memo && memo.length > MEMO_MAX_LENGTH) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '메모는 500자 이내로 입력해 주세요')
    }
    const lines = body.lines ?? []
    if (lines.length < 1 || lines.length > 100) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '품목은 1~100개까지 등록할 수 있습니다')
    }
    const itemIds = lines.map((line) => line.itemId ?? 0)
    if (new Set(itemIds).size !== itemIds.length) {
      return errorResponse(409, 'DUPLICATE_ITEM', '같은 부품이 두 번 이상 들어 있습니다')
    }
    for (const line of lines) {
      const item = mockItems.find((candidate) => candidate.id === line.itemId)
      if (!item) return errorResponse(404, 'ITEM_NOT_FOUND', '부품을 찾을 수 없습니다')
      if (!item.active) {
        return errorResponse(400, 'INACTIVE_ITEM', `비활성 부품입니다 (${item.sku})`)
      }
      if (!Number.isInteger(line.quantity) || (line.quantity ?? 0) < 1) {
        return errorResponse(400, 'INVALID_INPUT_VALUE', '수량은 1 이상 정수로 입력해 주세요')
      }
      if (!Number.isInteger(line.unitPrice) || (line.unitPrice ?? -1) < 0) {
        return errorResponse(400, 'INVALID_INPUT_VALUE', '단가는 0 이상 정수로 입력해 주세요')
      }
    }

    const id = Math.max(...mockPurchaseOrders.map((order) => order.id)) + 1
    const order: MockPurchaseOrder = {
      id,
      orderNumber: toOrderNumber(id),
      vendorId: vendor.id,
      warehouseId: warehouse.id,
      status: 'DRAFT',
      expectedArrivalDate: eta,
      memo,
      // 부품 SKU,이름,단위는 등록 시 스냅샷
      lines: lines.map((line, index) => {
        const item = mockItems.find((candidate) => candidate.id === line.itemId)
        return {
          lineNumber: index + 1,
          itemId: line.itemId ?? 0,
          itemSku: item?.sku ?? 'unknown',
          itemName: item?.name ?? 'unknown',
          unit: item?.unit ?? 'EA',
          quantity: line.quantity ?? 0,
          unitPrice: line.unitPrice ?? 0,
        }
      }),
      createdAt: nowKst(),
      createdByUserId: user.id,
      confirmedAt: null,
      confirmedByUserId: null,
      receivedAt: null,
      receivedByUserId: null,
      receiptDate: null,
      receiptMemo: null,
      canceledAt: null,
      canceledByUserId: null,
      cancelReason: null,
    }
    mockPurchaseOrders.push(order)
    return ok(toPurchaseOrderSummaryDto(order), 201)
  }),

  // 구매 주문 목록
  http.get(`${API_URL}/purchase-orders`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (isBranchRole(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const params = new URL(request.url).searchParams
    const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
    const statusParams = params.getAll('status')
    const orderNumber = params.get('orderNumber')
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? 10)
    const [sortField = 'createdAt', sortDirection = 'desc'] = (
      params.get('sort') ?? 'createdAt,desc'
    ).split(',')

    if (statusParams.some((status) => !isStatus(status))) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '주문 상태가 올바르지 않습니다')
    }
    if (!PAGE_SIZES.includes(size) || !Number.isInteger(page) || page < 0) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '페이지 조건이 올바르지 않습니다')
    }
    if (!isSortField(sortField) || (sortDirection !== 'asc' && sortDirection !== 'desc')) {
      return errorResponse(400, 'SORT_NOT_ALLOWED', '정렬 조건이 올바르지 않습니다')
    }
    const vendorId = params.get('vendorId')
    if (vendorId && !findMockVendor(Number(vendorId))) {
      return errorResponse(404, 'VENDOR_NOT_FOUND', '공급사를 찾을 수 없습니다')
    }

    let orders: MockPurchaseOrder[]
    // 주문 번호만 주면 기간,상태 기본값 없이 정확히 일치하는 0~1건
    if (orderNumber && !FILTER_KEYS.some((key) => params.has(key))) {
      orders = mockPurchaseOrders.filter((order) => order.orderNumber === orderNumber)
    } else {
      const range = parseRange(params)
      if (!range) return errorResponse(400, 'INVALID_DATE_RANGE', '조회 기간이 올바르지 않습니다')
      const statuses = statusParams.length > 0 ? statusParams : DEFAULT_STATUSES
      const overdue = params.get('overdue')
      orders = mockPurchaseOrders.filter((order) => {
        const vendorName = findMockVendor(order.vendorId)?.name.toLowerCase() ?? ''
        return (
          (!keyword ||
            order.orderNumber.toLowerCase().includes(keyword) ||
            vendorName.includes(keyword)) &&
          statuses.some((status) => status === order.status) &&
          matchesId(vendorId, order.vendorId) &&
          matchesId(params.get('warehouseId'), order.warehouseId) &&
          (!orderNumber || order.orderNumber === orderNumber) &&
          (overdue === null || String(isOverdue(order)) === overdue) &&
          inRange(order, range)
        )
      })
    }

    const sorted = orders
      .map(toPurchaseOrderSummaryDto)
      .sort(compareOrders(sortField, sortDirection))
    const content = sorted.slice(page * size, page * size + size)
    const totalPages = Math.ceil(sorted.length / size)
    return ok({
      content,
      page,
      size,
      totalElements: sorted.length,
      totalPages,
      hasNext: page + 1 < totalPages,
    })
  }),

  // 구매 주문 상세
  http.get(`${API_URL}/purchase-orders/:purchaseOrderId`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (isBranchRole(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const order = findMockPurchaseOrder(Number(params.purchaseOrderId))
    if (!order) {
      return errorResponse(404, 'PURCHASE_ORDER_NOT_FOUND', '구매 주문을 찾을 수 없습니다')
    }
    return ok(toPurchaseOrderDetailDto(order))
  }),

  // 확정 (DRAFT만). 등록 이후 바뀐 참조를 다시 검증한다
  http.post(`${API_URL}/purchase-orders/:purchaseOrderId/confirm`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (isBranchRole(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const order = findMockPurchaseOrder(Number(params.purchaseOrderId))
    if (!order) {
      return errorResponse(404, 'PURCHASE_ORDER_NOT_FOUND', '구매 주문을 찾을 수 없습니다')
    }
    if (order.status !== 'DRAFT') {
      return errorResponse(
        409,
        'INVALID_PURCHASE_ORDER_STATUS',
        '확정 대기 상태의 주문만 확정할 수 있습니다',
      )
    }
    if (!findMockVendor(order.vendorId)?.active) {
      return errorResponse(400, 'INACTIVE_VENDOR', '거래 중단된 공급사의 주문은 확정할 수 없습니다')
    }
    if (!findMockWarehouse(order.warehouseId)?.active) {
      return errorResponse(
        400,
        'INACTIVE_WAREHOUSE',
        '비활성 창고로 납품하는 주문은 확정할 수 없습니다',
      )
    }
    const inactiveSkus = order.lines
      .filter((line) => !mockItems.find((item) => item.id === line.itemId)?.active)
      .map((line) => line.itemSku)
    if (inactiveSkus.length > 0) {
      return errorResponse(
        400,
        'INACTIVE_ITEM',
        `비활성 부품이 포함되어 있습니다 (${inactiveSkus.join(', ')})`,
      )
    }
    if (order.expectedArrivalDate < todayKst()) {
      return errorResponse(
        400,
        'PAST_EXPECTED_ARRIVAL_DATE',
        '도착 희망일이 지나 확정할 수 없습니다',
      )
    }
    order.status = 'CONFIRMED'
    order.confirmedAt = nowKst()
    order.confirmedByUserId = user.id
    return ok(toPurchaseOrderSummaryDto(order))
  }),

  // 전량 입고 (CONFIRMED만). 이미 입고된 주문의 재시도는 현재 상세를 그대로 준다
  http.post(`${API_URL}/purchase-orders/:purchaseOrderId/receive`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (isBranchRole(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const order = findMockPurchaseOrder(Number(params.purchaseOrderId))
    if (!order) {
      return errorResponse(404, 'PURCHASE_ORDER_NOT_FOUND', '구매 주문을 찾을 수 없습니다')
    }
    if (order.status === 'RECEIVED') return ok(toPurchaseOrderDetailDto(order))
    if (order.status !== 'CONFIRMED') {
      return errorResponse(
        409,
        'INVALID_PURCHASE_ORDER_STATUS',
        '입고 대기 상태의 주문만 입고할 수 있습니다',
      )
    }
    const body = (await request.json()) as { receiptDate?: string; receiptMemo?: string | null }
    const receiptDate = body.receiptDate ?? ''
    const confirmedDate = order.confirmedAt?.slice(0, 10) ?? ''
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(receiptDate) ||
      receiptDate < confirmedDate ||
      receiptDate > todayKst()
    ) {
      return errorResponse(
        400,
        'INVALID_RECEIPT_DATE',
        '입고 일자는 확정일부터 오늘까지만 선택할 수 있습니다',
      )
    }
    const receiptMemo = body.receiptMemo?.trim() || null
    if (receiptMemo && receiptMemo.length > MEMO_MAX_LENGTH) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '메모는 500자 이내로 입력해 주세요')
    }
    if (!findMockWarehouse(order.warehouseId)?.active) {
      return errorResponse(400, 'INACTIVE_WAREHOUSE', '비활성 창고로는 입고할 수 없습니다')
    }

    // 재고 반영 + 입고 원장 (라인마다 한 건)
    const receivedAt = nowKst()
    order.lines.forEach((line) => {
      let stock = mockStocks.find(
        (candidate) =>
          candidate.itemId === line.itemId && candidate.warehouseId === order.warehouseId,
      )
      if (!stock) {
        stock = {
          id: Math.max(...mockStocks.map((candidate) => candidate.id)) + 1,
          itemId: line.itemId,
          warehouseId: order.warehouseId,
          quantity: 0,
          version: 0,
        }
        mockStocks.push(stock)
      }
      const previous = stock.quantity
      stock.quantity += line.quantity
      stock.version += 1
      mockMovements.push({
        id: Math.max(...mockMovements.map((movement) => movement.id)) + 1,
        stockId: stock.id,
        itemId: line.itemId,
        warehouseId: order.warehouseId,
        movementType: 'INBOUND',
        deltaQuantity: line.quantity,
        previousQuantity: previous,
        newQuantity: stock.quantity,
        referenceType: 'PURCHASE_ORDER',
        referenceId: order.id,
        referenceNumber: order.orderNumber,
        reason: '발주 입고',
        memo: receiptMemo,
        actorUserId: user.id,
        inputMethod: null,
        unitPrice: null,
        createdAt: receivedAt,
      })
    })
    order.status = 'RECEIVED'
    order.receivedAt = receivedAt
    order.receivedByUserId = user.id
    order.receiptDate = receiptDate
    order.receiptMemo = receiptMemo
    return ok(toPurchaseOrderDetailDto(order))
  }),

  // 취소 (ADMIN, 본사 매니저). DRAFT, 입고 전 CONFIRMED만
  http.post(`${API_URL}/purchase-orders/:purchaseOrderId/cancel`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (user.role !== ROLE.ADMIN && user.role !== ROLE.HQ_MANAGER) {
      return errorResponse(403, 'FORBIDDEN', '구매 주문 취소 권한이 없습니다')
    }
    const order = findMockPurchaseOrder(Number(params.purchaseOrderId))
    if (!order) {
      return errorResponse(404, 'PURCHASE_ORDER_NOT_FOUND', '구매 주문을 찾을 수 없습니다')
    }
    const body = (await request.json()) as { cancelReason?: string }
    const cancelReason = (body.cancelReason ?? '').trim()
    if (!cancelReason || cancelReason.length > MEMO_MAX_LENGTH) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '취소 사유는 1~500자로 입력해 주세요', [
        { field: 'cancelReason', message: '취소 사유를 입력해 주세요' },
      ])
    }
    // 같은 사유로 다시 보내면 기존 결과
    if (order.status === 'CANCELED' && order.cancelReason === cancelReason) {
      return ok(toPurchaseOrderSummaryDto(order))
    }
    if (order.status === 'RECEIVED') {
      return errorResponse(
        409,
        'PURCHASE_ORDER_ALREADY_RECEIVED',
        '입고된 주문은 취소할 수 없습니다',
      )
    }
    if (order.status !== 'DRAFT' && order.status !== 'CONFIRMED') {
      return errorResponse(409, 'INVALID_PURCHASE_ORDER_STATUS', '이미 취소된 주문입니다')
    }
    order.status = 'CANCELED'
    order.canceledAt = nowKst()
    order.canceledByUserId = user.id
    order.cancelReason = cancelReason
    return ok(toPurchaseOrderSummaryDto(order))
  }),
]
