import { delay, type AnyHandler } from 'msw'
import { http } from 'msw/http'
import type { FieldError } from '@/shared/api/apiError'
import { isBranchRole } from '@/shared/auth/permissions'
import { mockItems } from '@/mocks/data/items'
import { addDays, nowKst, todayKst } from '@/mocks/data/purchaseOrders'
import {
  canCancelSalesOrder,
  canViewSalesOrder,
  findMockSalesOrder,
  isApprover,
  mockSalesOrders,
  nextMockSalesOrderId,
  overdueDaysOf,
  toActor,
  toKstDate,
  toSalesOrderDetailDto,
  toSalesOrderNumber,
  toSalesOrderSummaryDto,
  transition,
  urgencyOf,
  type MockSalesOrder,
  type MockSalesOrderStatus,
  type MockUrgency,
} from '@/mocks/data/salesOrders'
import { mockMovements, mockStocks, type MockStock } from '@/mocks/data/stocks'
import type { MockUser } from '@/mocks/data/users'
import { findMockWarehouse } from '@/mocks/data/warehouses'
import { API_URL, errorResponse, getRequestUser, ok } from '@/mocks/mockUtils'

// 판매 주문(SO) API SO-01~08. 명세: .claude-local/api-spec/sales-service
// 오류 코드 · 페이지 크기는 erp-sales 실제 코드(dev 33d0e62)를 따른다: 접두사 없음, size 기본 10 · 최대 50
// SO-05~08(승인 · 반려 · 취소 · 도착)은 아직 백엔드에 없어 명세 기준이다. 오류 본문은 공통 { status, code, message, errors? }

const STATUSES: MockSalesOrderStatus[] = [
  'REQUESTED',
  'APPROVING',
  'APPROVED',
  'RECEIVING',
  'REJECTED',
  'CANCELED',
  'RECEIVED',
]
const DEFAULT_STATUSES: MockSalesOrderStatus[] = [
  'REQUESTED',
  'APPROVING',
  'APPROVED',
  'RECEIVING',
  'RECEIVED',
]
// 비동기 승인, 도착: 접수(202) 후 재고 반영까지 걸리는 시간
const PROCESSING_MS = 1500
const SORT_FIELDS = ['requestedAt', 'desiredArrivalDate', 'urgency'] as const
const REJECT_REASONS = ['OUT_OF_STOCK', 'POLICY_VIOLATION', 'DUPLICATE_REQUEST', 'OTHER']
const CANCEL_REASONS = [
  'BRANCH_WITHDRAWN',
  'INPUT_ERROR',
  'DUPLICATE_REQUEST',
  'STOCK_UNAVAILABLE',
  'OTHER',
]
const DEFAULT_PERIOD_DAYS = 90
const MAX_PERIOD_DAYS = 365
const RECENT_DAYS = 30
const MEMO_MAX_LENGTH = 500
const MAX_LINES = 50
const MAX_ARRIVAL_DAYS = 60
const MAX_PAGE_SIZE = 50
const DEFAULT_PAGE_SIZE = 10
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

type CreateBody = {
  desiredArrivalDate?: string
  requestMemo?: string | null
  lines?: { itemId?: number; quantity?: number; urgency?: string }[]
}
type VersionBody = { version?: number }
type ReasonBody = VersionBody & { reasonCode?: string; memo?: string | null }
type ReceiveBody = VersionBody & { arrivalDate?: string; arrivalMemo?: string | null }

function isStatus(value: string): value is MockSalesOrderStatus {
  return STATUSES.some((status) => status === value)
}

function isSortField(value: string): value is (typeof SORT_FIELDS)[number] {
  return SORT_FIELDS.some((field) => field === value)
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / (24 * 60 * 60 * 1000))
}

// --- 공통 응답 ---

/** 로그인 확인. 비밀번호 변경 전 토큰은 허용 목록 밖이라 403 */
function authorize(request: Request): MockUser | Response {
  const user = getRequestUser(request)
  if (!user) return errorResponse(401, 'UNAUTHORIZED', '인증이 필요합니다.')
  if (user.passwordChangeRequired) {
    return errorResponse(403, 'PASSWORD_CHANGE_REQUIRED', '비밀번호를 변경해야 합니다')
  }
  return user
}

function forbidden() {
  return errorResponse(403, 'ACCESS_DENIED', '권한이 없습니다')
}

function notFound() {
  return errorResponse(404, 'SALES_ORDER_NOT_FOUND', '지점 발주를 찾을 수 없습니다')
}

function invalidInput(fieldErrors: FieldError[], message = '입력값을 확인해 주세요') {
  return errorResponse(400, 'INVALID_INPUT_VALUE', message, fieldErrors)
}

/** 다른 지점 주문은 없는 것처럼 404 */
function findVisibleOrder(user: MockUser, salesOrderId: unknown): MockSalesOrder | Response {
  const order = findMockSalesOrder(Number(salesOrderId))
  if (!order || !canViewSalesOrder(user, order)) return notFound()
  return order
}

/** 상태 변경 공통: version 필수 → 상태 → version 일치 순서로 확인 */
function checkTransition(
  order: MockSalesOrder,
  version: unknown,
  expected: MockSalesOrderStatus,
): Response | undefined {
  if (typeof version !== 'number') {
    return invalidInput([{ field: 'version', message: 'version은 필수입니다' }])
  }
  if (order.status !== expected) {
    return errorResponse(409, 'INVALID_STATUS', '현재 상태에서는 처리할 수 없는 주문입니다')
  }
  if (order.version !== version) {
    return errorResponse(
      409,
      'VERSION_CONFLICT',
      '다른 사용자가 먼저 주문을 변경했습니다. 다시 조회해 주세요',
    )
  }
}

/** 사유 코드 · 메모 확인 (반려 · 취소). OTHER는 메모 필수 */
function checkReason(body: ReasonBody, allowed: string[]): Response | undefined {
  if (!body.reasonCode || !allowed.includes(body.reasonCode)) {
    return invalidInput([{ field: 'reasonCode', message: '사유를 선택해 주세요' }])
  }
  const memo = body.memo?.trim() ?? ''
  if (memo.length > MEMO_MAX_LENGTH) {
    return invalidInput([{ field: 'memo', message: '메모는 500자 이내로 입력해 주세요' }])
  }
  if (body.reasonCode === 'OTHER' && memo.length === 0) {
    return errorResponse(400, 'MEMO_REQUIRED', '기타 사유는 메모를 입력해 주세요')
  }
}

// --- 재고 반영 (실서버는 Inventory 내부 API가 주문 단위로 전량 처리) ---

function findStock(itemId: number, warehouseId: number): MockStock | undefined {
  return mockStocks.find((stock) => stock.itemId === itemId && stock.warehouseId === warehouseId)
}

function applyStock(
  order: MockSalesOrder,
  warehouseId: number,
  direction: 'OUTBOUND' | 'INBOUND',
  actor: MockUser,
  createdAt: string,
) {
  order.lines.forEach((line) => {
    let stock = findStock(line.itemId, warehouseId)
    if (!stock) {
      stock = {
        id: Math.max(...mockStocks.map((candidate) => candidate.id)) + 1,
        itemId: line.itemId,
        warehouseId,
        quantity: 0,
        version: 0,
      }
      mockStocks.push(stock)
    }
    const previous = stock.quantity
    const delta = direction === 'OUTBOUND' ? -line.quantity : line.quantity
    stock.quantity += delta
    stock.version += 1
    mockMovements.push({
      id: Math.max(...mockMovements.map((movement) => movement.id)) + 1,
      stockId: stock.id,
      itemId: line.itemId,
      warehouseId,
      movementType: direction,
      deltaQuantity: delta,
      previousQuantity: previous,
      newQuantity: stock.quantity,
      referenceType: 'SALES_ORDER',
      referenceId: order.id,
      referenceNumber: order.orderNumber,
      reason: direction === 'OUTBOUND' ? '지점 출고' : '지점 도착 입고',
      memo: null,
      actorUserId: actor.id,
      inputMethod: null,
      unitPrice: null,
      createdAt,
    })
  })
}

// --- 비동기 처리 (실서버는 Kafka saga). 시작, 실패에는 이력이 남지 않는다 ---

function startProcessing(order: MockSalesOrder, status: 'APPROVING' | 'RECEIVING') {
  order.status = status
  order.version += 1
}

function revertProcessing(order: MockSalesOrder, status: 'REQUESTED' | 'APPROVED') {
  order.status = status
  order.version += 1
}

function finishApprove(order: MockSalesOrder, user: MockUser) {
  if (order.status !== 'APPROVING') return
  const isShort = order.lines.some(
    (line) => (findStock(line.itemId, order.shippingWarehouseId)?.quantity ?? 0) < line.quantity,
  )
  if (isShort) {
    revertProcessing(order, 'REQUESTED')
    return
  }
  const approvedAt = nowKst()
  applyStock(order, order.shippingWarehouseId, 'OUTBOUND', user, approvedAt)
  transition(order, 'APPROVE', 'APPROVED', user, approvedAt)
  order.approvedByUserId = user.id
  order.approvedByName = user.name
  order.approvedAt = approvedAt
}

function finishReceive(
  order: MockSalesOrder,
  user: MockUser,
  arrivalDate: string,
  arrivalMemo: string | null,
) {
  if (order.status !== 'RECEIVING') return
  if (findMockWarehouse(order.branchWarehouseId)?.active === false) {
    revertProcessing(order, 'APPROVED')
    return
  }
  const receivedAt = nowKst()
  applyStock(order, order.branchWarehouseId, 'INBOUND', user, receivedAt)
  transition(order, 'RECEIVE', 'RECEIVED', user, receivedAt)
  order.arrivalDate = arrivalDate
  order.arrivalMemo = arrivalMemo
  order.receivedByUserId = user.id
  order.receivedByName = user.name
  order.receivedAt = receivedAt
}

// --- 목록 조건 ---

type ListQuery = {
  keyword: string
  branchWarehouseId: number | null
  statuses: MockSalesOrderStatus[]
  from: string
  to: string
  isOverdueOnly: boolean
  page: number
  size: number
  sortField: (typeof SORT_FIELDS)[number]
  isAscending: boolean
}

function parseListQuery(user: MockUser, params: URLSearchParams): ListQuery | Response {
  // 명세는 쉼표 구분(statuses=A,B). 반복 형식(statuses=A&statuses=B)도 받아 준다
  const rawStatuses = params
    .getAll('statuses')
    .flatMap((value) => value.split(','))
    .map((value) => value.trim())
    .filter(Boolean)
  if (!rawStatuses.every(isStatus)) {
    return invalidInput([{ field: 'statuses', message: '허용하지 않는 상태입니다' }])
  }

  const today = todayKst()
  const to = params.get('to') ?? today
  const from = params.get('from') ?? addDays(to, -DEFAULT_PERIOD_DAYS)
  if (!DATE_PATTERN.test(from) || !DATE_PATTERN.test(to)) {
    return errorResponse(400, 'INVALID_PERIOD', '조회 기간 형식이 올바르지 않습니다')
  }
  if (from > to || daysBetween(from, to) > MAX_PERIOD_DAYS) {
    return errorResponse(400, 'INVALID_PERIOD', '조회 기간은 최대 365일입니다')
  }

  const [sortField = 'requestedAt', sortDirection = 'desc'] = (
    params.get('sort') ?? 'requestedAt,desc'
  ).split(',')
  if (!isSortField(sortField) || (sortDirection !== 'asc' && sortDirection !== 'desc')) {
    return errorResponse(400, 'SORT_NOT_ALLOWED', '허용하지 않는 정렬입니다')
  }

  const page = Number(params.get('page') ?? 0)
  const size = Number(params.get('size') ?? DEFAULT_PAGE_SIZE)
  if (
    !Number.isInteger(page) ||
    page < 0 ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > MAX_PAGE_SIZE
  ) {
    return invalidInput([{ field: 'size', message: '페이지 값이 올바르지 않습니다' }])
  }

  // 지점 역할은 지점 필터를 무시하고 본인 지점으로 고정
  const requestedBranch = params.get('branchWarehouseId')
  const branchWarehouseId = isBranchRole(user.role)
    ? user.warehouseId
    : requestedBranch
      ? Number(requestedBranch)
      : null

  return {
    keyword: (params.get('keyword') ?? '').trim().toLowerCase(),
    branchWarehouseId,
    statuses: rawStatuses.length > 0 ? rawStatuses : DEFAULT_STATUSES,
    from,
    to,
    isOverdueOnly: params.get('overdue') === 'true',
    page,
    size,
    sortField,
    isAscending: sortDirection === 'asc',
  }
}

const URGENCY_RANK: Record<MockUrgency, number> = { NORMAL: 0, URGENT: 1 }

function compareBySortField(a: MockSalesOrder, b: MockSalesOrder, query: ListQuery): number {
  if (query.sortField === 'requestedAt') {
    return Date.parse(a.requestedAt) - Date.parse(b.requestedAt)
  }
  if (query.sortField === 'desiredArrivalDate') {
    return a.desiredArrivalDate.localeCompare(b.desiredArrivalDate)
  }
  return URGENCY_RANK[urgencyOf(a)] - URGENCY_RANK[urgencyOf(b)]
}

function compareOrders(a: MockSalesOrder, b: MockSalesOrder, query: ListQuery): number {
  const result = compareBySortField(a, b, query)
  // 같으면 최근 요청 먼저
  return (query.isAscending ? result : -result) || b.id - a.id
}

/** 본사는 전체(지점 필터 가능), 지점은 본인 지점 */
function scopedOrders(user: MockUser, branchWarehouseId: number | null): MockSalesOrder[] {
  return mockSalesOrders.filter(
    (order) =>
      canViewSalesOrder(user, order) &&
      (branchWarehouseId === null || order.branchWarehouseId === branchWarehouseId),
  )
}

/** 반려 · 취소된 일시 = 마지막 이력 일시 */
function closedAt(order: MockSalesOrder): string {
  return order.histories[order.histories.length - 1]?.createdAt ?? order.requestedAt
}

export const salesOrderHandlers: AnyHandler[] = [
  // API SO-02 KPI 카드 집계. 목록 필터와 무관하게 현재 시점 기준
  http.get(`${API_URL}/sales-orders/overview`, async ({ request }) => {
    await delay()
    const user = authorize(request)
    if (user instanceof Response) return user
    const branchParam = new URL(request.url).searchParams.get('branchWarehouseId')
    const orders = scopedOrders(
      user,
      branchParam && !isBranchRole(user.role) ? Number(branchParam) : null,
    )

    const recentFrom = addDays(todayKst(), -RECENT_DAYS)
    // 처리 중은 이전 상태에 합쳐 센다 (요청 = 요청 + 승인 처리 중, 승인 = 승인 + 도착 처리 중)
    const requested = orders.filter(
      (order) => order.status === 'REQUESTED' || order.status === 'APPROVING',
    )
    const approved = orders.filter(
      (order) => order.status === 'APPROVED' || order.status === 'RECEIVING',
    )
    return ok({
      activeCount: requested.length + approved.length,
      requestedCount: requested.length,
      requestedUrgentCount: requested.filter((order) => urgencyOf(order) === 'URGENT').length,
      approvedCount: approved.length,
      approvedOverdueCount: approved.filter((order) => overdueDaysOf(order) > 0).length,
      overdueCount: orders.filter((order) => overdueDaysOf(order) > 0).length,
      receivedCount: orders.filter(
        (order) => order.status === 'RECEIVED' && toKstDate(order.receivedAt ?? '') >= recentFrom,
      ).length,
      rejectedOrCanceledCount: orders.filter(
        (order) =>
          (order.status === 'REJECTED' || order.status === 'CANCELED') &&
          toKstDate(closedAt(order)) >= recentFrom,
      ).length,
    })
  }),

  // API SO-01 목록 (SO-01 본사 · SO-04 지점 화면)
  http.get(`${API_URL}/sales-orders`, async ({ request }) => {
    await delay()
    const user = authorize(request)
    if (user instanceof Response) return user
    const query = parseListQuery(user, new URL(request.url).searchParams)
    if (query instanceof Response) return query

    const filtered = scopedOrders(user, query.branchWarehouseId)
      .filter((order) => {
        const requestedDate = toKstDate(order.requestedAt)
        return (
          query.statuses.includes(order.status) &&
          requestedDate >= query.from &&
          requestedDate <= query.to &&
          (!query.isOverdueOnly || overdueDaysOf(order) > 0) &&
          (!query.keyword ||
            order.orderNumber.toLowerCase().includes(query.keyword) ||
            order.requestedByName.toLowerCase().includes(query.keyword))
        )
      })
      .sort((a, b) => compareOrders(a, b, query))

    const totalPages = Math.ceil(filtered.length / query.size)
    const start = query.page * query.size
    return ok({
      content: filtered
        .slice(start, start + query.size)
        .map((order) => toSalesOrderSummaryDto(order, user)),
      page: query.page,
      size: query.size,
      totalElements: filtered.length,
      totalPages,
      hasNext: query.page + 1 < totalPages,
    })
  }),

  // API SO-03 상세. 다른 지점 주문은 404
  http.get(`${API_URL}/sales-orders/:salesOrderId`, async ({ request, params }) => {
    await delay()
    const user = authorize(request)
    if (user instanceof Response) return user
    const order = findVisibleOrder(user, params.salesOrderId)
    if (order instanceof Response) return order
    return ok(toSalesOrderDetailDto(order, user))
  }),

  // API SO-04 요청 등록 (지점만). 바로 REQUESTED, 재고는 확인 · 예약하지 않는다
  http.post(`${API_URL}/sales-orders`, async ({ request }) => {
    await delay()
    const user = authorize(request)
    if (user instanceof Response) return user
    if (!isBranchRole(user.role) || user.warehouseId === null) return forbidden()

    const body = (await request.json()) as CreateBody
    const desiredArrivalDate = body.desiredArrivalDate ?? ''
    const today = todayKst()
    if (
      !DATE_PATTERN.test(desiredArrivalDate) ||
      desiredArrivalDate <= today ||
      desiredArrivalDate > addDays(today, MAX_ARRIVAL_DAYS)
    ) {
      return errorResponse(
        400,
        'INVALID_ARRIVAL_DATE',
        '도착 희망일은 내일부터 60일 이내로 선택해 주세요',
      )
    }
    const requestMemo = body.requestMemo?.trim() || null
    if (requestMemo && requestMemo.length > MEMO_MAX_LENGTH) {
      return invalidInput([{ field: 'requestMemo', message: '메모는 500자 이내로 입력해 주세요' }])
    }

    const lines = body.lines ?? []
    if (lines.length === 0) {
      return invalidInput([{ field: 'lines', message: '부품을 1개 이상 추가해 주세요' }])
    }
    if (lines.length > MAX_LINES) {
      return errorResponse(400, 'TOO_MANY_LINES', '부품은 50개까지 요청할 수 있습니다')
    }
    const lineErrors = lines.flatMap((line, index): FieldError[] => {
      if (!Number.isInteger(line.quantity) || (line.quantity ?? 0) < 1) {
        return [
          { field: `lines[${index}].quantity`, message: '수량은 1 이상 정수로 입력해 주세요' },
        ]
      }
      if (line.urgency !== undefined && line.urgency !== 'NORMAL' && line.urgency !== 'URGENT') {
        return [{ field: `lines[${index}].urgency`, message: '긴급 여부가 올바르지 않습니다' }]
      }
      return []
    })
    if (lineErrors.length > 0) return invalidInput(lineErrors)
    const itemIds = lines.map((line) => line.itemId)
    if (new Set(itemIds).size !== itemIds.length) {
      return errorResponse(400, 'DUPLICATE_ITEM', '같은 부품을 두 번 요청할 수 없습니다')
    }
    const unavailable = lines.flatMap((line, index): FieldError[] => {
      const item = mockItems.find((candidate) => candidate.id === line.itemId)
      return item?.active
        ? []
        : [{ field: `lines[${index}].itemId`, message: '사용할 수 없는 부품입니다' }]
    })
    if (unavailable.length > 0) {
      return errorResponse(
        400,
        'ITEM_UNAVAILABLE',
        '비활성 또는 미등록 부품이 있습니다',
        unavailable,
      )
    }

    // 출고 창고 = 지점 창고의 담당 공급 창고 (요청 시 고정)
    const branch = findMockWarehouse(user.warehouseId)
    const shipping = findMockWarehouse(branch?.supplyWarehouseId ?? 0)
    if (!branch?.active || !shipping?.active) {
      return errorResponse(
        409,
        'SHIP_WAREHOUSE_NOT_MAPPED',
        '지점의 담당 출고 창고를 찾을 수 없습니다. 본사에 문의해 주세요',
      )
    }

    const id = nextMockSalesOrderId()
    const requestedAt = nowKst()
    const order: MockSalesOrder = {
      id,
      orderNumber: toSalesOrderNumber(id, requestedAt),
      status: 'REQUESTED',
      branchWarehouseId: branch.id,
      branchWarehouseName: branch.name,
      shippingWarehouseId: shipping.id,
      shippingWarehouseName: shipping.name,
      requestedByUserId: user.id,
      requestedByName: user.name,
      requestedAt,
      desiredArrivalDate,
      requestMemo,
      approvedByUserId: null,
      approvedByName: null,
      approvedAt: null,
      arrivalDate: null,
      arrivalMemo: null,
      receivedByUserId: null,
      receivedByName: null,
      receivedAt: null,
      version: 0,
      lines: lines.map((line, index) => {
        // 위에서 활성 부품인지 확인했다
        const item = mockItems.find((candidate) => candidate.id === line.itemId)
        return {
          lineNumber: index + 1,
          itemId: item?.id ?? 0,
          itemSku: item?.sku ?? '',
          itemName: item?.name ?? '',
          unit: item?.unit ?? '',
          urgency: line.urgency === 'URGENT' ? 'URGENT' : 'NORMAL',
          quantity: line.quantity ?? 0,
          unitPrice: item?.unitPrice ?? 0,
        }
      }),
      histories: [
        {
          action: 'REQUEST',
          previousStatus: null,
          newStatus: 'REQUESTED',
          reasonCode: null,
          memo: null,
          ...toActor(user),
          createdAt: requestedAt,
        },
      ],
    }
    mockSalesOrders.push(order)
    return ok(toSalesOrderSummaryDto(order, user), 201)
  }),

  // API SO-05 승인 = 출고 (ADMIN, HQ_MANAGER). 비동기: 202 APPROVING으로 접수하고 잠시 뒤 재고를 반영한다
  // 부분 승인 없음: 한 라인이라도 부족하면 REQUESTED로 되돌린다 (사유는 내려가지 않는다)
  http.post(`${API_URL}/sales-orders/:salesOrderId/approve`, async ({ request, params }) => {
    await delay()
    const user = authorize(request)
    if (user instanceof Response) return user
    if (!isApprover(user)) return forbidden()
    const order = findVisibleOrder(user, params.salesOrderId)
    if (order instanceof Response) return order
    const body = (await request.json()) as VersionBody
    const invalid = checkTransition(order, body.version, 'REQUESTED')
    if (invalid) return invalid

    startProcessing(order, 'APPROVING')
    setTimeout(() => finishApprove(order, user), PROCESSING_MS)
    return ok(toSalesOrderSummaryDto(order, user), 202)
  }),

  // API SO-06 반려 (ADMIN, HQ_MANAGER). 재고 변동 없음
  http.post(`${API_URL}/sales-orders/:salesOrderId/reject`, async ({ request, params }) => {
    await delay()
    const user = authorize(request)
    if (user instanceof Response) return user
    if (!isApprover(user)) return forbidden()
    const order = findVisibleOrder(user, params.salesOrderId)
    if (order instanceof Response) return order
    const body = (await request.json()) as ReasonBody
    const invalid =
      checkReason(body, REJECT_REASONS) ?? checkTransition(order, body.version, 'REQUESTED')
    if (invalid) return invalid

    transition(order, 'REJECT', 'REJECTED', user, nowKst(), {
      reasonCode: body.reasonCode,
      memo: body.memo?.trim() || null,
    })
    return ok(toSalesOrderSummaryDto(order, user))
  }),

  // API SO-07 취소. 본사 승인권자 · 점장(자기 지점) · 직원(본인 요청). 승인(출고)된 주문은 취소 불가
  http.post(`${API_URL}/sales-orders/:salesOrderId/cancel`, async ({ request, params }) => {
    await delay()
    const user = authorize(request)
    if (user instanceof Response) return user
    const order = findVisibleOrder(user, params.salesOrderId)
    if (order instanceof Response) return order
    if (!canCancelSalesOrder(user, order)) return forbidden()
    const body = (await request.json()) as ReasonBody
    const invalid =
      checkReason(body, CANCEL_REASONS) ?? checkTransition(order, body.version, 'REQUESTED')
    if (invalid) return invalid

    transition(order, 'CANCEL', 'CANCELED', user, nowKst(), {
      reasonCode: body.reasonCode,
      memo: body.memo?.trim() || null,
    })
    return ok(toSalesOrderSummaryDto(order, user))
  }),

  // API SO-08 도착 확인 (지점, 자기 지점). 도착 수량 = 승인 수량 전량
  // 비동기: 202 RECEIVING으로 접수하고 잠시 뒤 지점 재고를 반영한다 (지점 창고가 비활성이면 APPROVED로 되돌림)
  http.post(`${API_URL}/sales-orders/:salesOrderId/receive`, async ({ request, params }) => {
    await delay()
    const user = authorize(request)
    if (user instanceof Response) return user
    if (!isBranchRole(user.role)) return forbidden()
    const order = findVisibleOrder(user, params.salesOrderId)
    if (order instanceof Response) return order
    const body = (await request.json()) as ReceiveBody
    const invalid = checkTransition(order, body.version, 'APPROVED')
    if (invalid) return invalid

    const arrivalDate = body.arrivalDate ?? ''
    const approvedDate = toKstDate(order.approvedAt ?? order.requestedAt)
    if (!DATE_PATTERN.test(arrivalDate) || arrivalDate < approvedDate || arrivalDate > todayKst()) {
      return errorResponse(
        400,
        'INVALID_ARRIVAL_DATE',
        '도착 일자는 승인일부터 오늘까지만 선택할 수 있습니다',
      )
    }
    const arrivalMemo = body.arrivalMemo?.trim() || null
    if (arrivalMemo && arrivalMemo.length > MEMO_MAX_LENGTH) {
      return invalidInput([{ field: 'arrivalMemo', message: '메모는 500자 이내로 입력해 주세요' }])
    }

    startProcessing(order, 'RECEIVING')
    setTimeout(() => finishReceive(order, user, arrivalDate, arrivalMemo), PROCESSING_MS)
    return ok(toSalesOrderSummaryDto(order, user), 202)
  }),
]
