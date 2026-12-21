import { delay, type AnyHandler } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { findMockCategory, mockItems, type MockItem } from '@/mocks/data/items'
import { mockMovements, mockStocks, toAdjustmentNumber, type MockStock } from '@/mocks/data/stocks'
import { findMockMyWarehouse, findMockWarehouse, type MockWarehouse } from '@/mocks/data/warehouses'
import { toItemOptionPage } from '@/mocks/itemOptions'
import { API_URL, errorResponse, getRequestUser } from '@/mocks/mockUtils'
import { isBranchRole, ROLE } from '@/shared/auth/permissions'
import type { MockUser } from '@/mocks/data/users'

type StockStatus = 'OUT_OF_STOCK' | 'LOW' | 'NORMAL' | 'OVERSTOCK'

// 재고 행 + 계산값 (서버가 Item 일괄 조회로 받은 부품명 · 안전재고를 붙인 모양)
type StockRow = {
  stock: MockStock
  item: MockItem
  warehouse: MockWarehouse
  status: StockStatus
  lastAdjustedAt: string | null
}

const STATUS_PRIORITY: Record<StockStatus, number> = {
  OUT_OF_STOCK: 0,
  LOW: 1,
  NORMAL: 2,
  OVERSTOCK: 3,
}

const SORTABLE_FIELDS = [
  'itemSku',
  'itemName',
  'warehouseName',
  'currentQuantity',
  'safetyQuantity',
  'status',
  'lastAdjustedAt',
  'shortagePriority',
] as const
type SortField = (typeof SORTABLE_FIELDS)[number]

const STOCK_STATUSES: readonly StockStatus[] = ['OUT_OF_STOCK', 'LOW', 'NORMAL', 'OVERSTOCK']
const PAGE_SIZES = [10, 20, 50]
const RECENT_DAYS = 7

function ok(data: unknown, status = 200) {
  return HttpResponse.json({ status, data }, { status })
}

function isSortField(value: string): value is SortField {
  return SORTABLE_FIELDS.some((field) => field === value)
}

function isStockStatus(value: string): value is StockStatus {
  return STOCK_STATUSES.some((status) => status === value)
}

// 재고 상태 산정 (처음 만족하는 조건): 없음 → 부족 → 과잉 → 정상
// '부족' 묶음 = 안전재고 미만 + 무재고 (2026-12-20 회의 결론, 백엔드 쿼리 변경 예정)
// 행 상태(배지)는 그대로: 0이면 없음, 1개 이상 안전재고 미만이면 부족
function isShortageStatus(status: StockStatus): boolean {
  return status === 'LOW' || status === 'OUT_OF_STOCK'
}

function toStatus(quantity: number, safety: number): StockStatus {
  if (quantity === 0) return 'OUT_OF_STOCK'
  if (quantity < safety) return 'LOW'
  if (safety > 0 && quantity > safety * 2.5) return 'OVERSTOCK'
  return 'NORMAL'
}

// 지점 역할은 소속 지점 창고만. 소속을 못 찾으면 전사로 바꾸지 않고 빈 범위
function getScopeWarehouseIds(user: MockUser): Set<number> | null {
  if (!isBranchRole(user.role)) return null
  const mine = findMockMyWarehouse(user)
  return new Set(mine ? [mine.id] : [])
}

function lastAdjustedAt(stockId: number): string | null {
  const adjusted = mockMovements
    .filter((movement) => movement.stockId === stockId && movement.movementType === 'ADJUST')
    .map((movement) => movement.createdAt)
    .sort()
  return adjusted.at(-1) ?? null
}

// 권한 범위 안의 활성 창고 재고 행
function getScopedRows(user: MockUser): StockRow[] {
  const scope = getScopeWarehouseIds(user)
  return mockStocks.flatMap((stock) => {
    const item = mockItems.find((candidate) => candidate.id === stock.itemId)
    const warehouse = findMockWarehouse(stock.warehouseId)
    if (!item || !warehouse || !warehouse.active) return []
    if (scope && !scope.has(warehouse.id)) return []
    return [
      {
        stock,
        item,
        warehouse,
        status: toStatus(stock.quantity, item.safetyQuantity),
        lastAdjustedAt: lastAdjustedAt(stock.id),
      },
    ]
  })
}

// 현재고 / 안전재고 비율. 안전재고 0은 같은 상태 안에서 맨 뒤
function shortageRatio(row: StockRow): number {
  const safety = row.item.safetyQuantity
  return safety > 0 ? row.stock.quantity / safety : Number.POSITIVE_INFINITY
}

function compareRows(field: SortField, direction: 'asc' | 'desc') {
  const sign = direction === 'asc' ? 1 : -1
  return (a: StockRow, b: StockRow): number => {
    const byId = a.stock.id - b.stock.id
    switch (field) {
      case 'itemSku':
        return sign * a.item.sku.localeCompare(b.item.sku) || byId
      case 'itemName':
        return sign * a.item.name.localeCompare(b.item.name, 'ko') || byId
      case 'warehouseName':
        return sign * a.warehouse.name.localeCompare(b.warehouse.name, 'ko') || byId
      case 'currentQuantity':
        return sign * (a.stock.quantity - b.stock.quantity) || byId
      case 'safetyQuantity':
        return sign * (a.item.safetyQuantity - b.item.safetyQuantity) || byId
      case 'status':
        return sign * (STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status]) || byId
      case 'shortagePriority': {
        const byStatus = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status]
        if (byStatus !== 0) return byStatus
        const ratioA = shortageRatio(a)
        const ratioB = shortageRatio(b)
        if (ratioA !== ratioB) return ratioA < ratioB ? -1 : 1
        return byId
      }
      case 'lastAdjustedAt': {
        // NULL은 방향과 관계없이 마지막. 동률은 내림차순이면 id DESC
        if (a.lastAdjustedAt === null || b.lastAdjustedAt === null) {
          if (a.lastAdjustedAt === b.lastAdjustedAt) return byId
          return a.lastAdjustedAt === null ? 1 : -1
        }
        return sign * a.lastAdjustedAt.localeCompare(b.lastAdjustedAt) || sign * byId
      }
    }
  }
}

function toSummaryDto(row: StockRow) {
  return {
    id: row.stock.id,
    itemId: row.item.id,
    itemSku: row.item.sku,
    itemName: row.item.name,
    warehouseId: row.warehouse.id,
    warehouseName: row.warehouse.name,
    currentQuantity: row.stock.quantity,
    safetyQuantity: row.item.safetyQuantity,
    status: row.status,
    lastAdjustedAt: row.lastAdjustedAt,
  }
}

function categoryPath(item: MockItem): string[] {
  const category = findMockCategory(item.categoryId)
  const parent =
    category?.parentCategoryId == null ? undefined : findMockCategory(category.parentCategoryId)
  return [parent?.name, category?.name].filter((name): name is string => Boolean(name))
}

const ADJUSTMENT_TYPES = ['INCREASE', 'DECREASE', 'SET'] as const
const ADJUSTMENT_REASONS = ['MISSING_RECEIPT', 'DAMAGE', 'STOCKTAKE', 'RETURN', 'OTHER'] as const
const ADJUSTMENT_QUANTITY_MAX = 1_000_000

type AdjustmentBody = {
  itemId?: unknown
  warehouseId?: unknown
  adjustmentType?: unknown
  quantity?: unknown
  reason?: unknown
  memo?: unknown
  version?: unknown
}

// 멱등 키 -> 처음 처리한 조정 (같은 키로 다시 오면 다시 조정하지 않는다)
const processedAdjustments = new Map<string, { signature: string; stockId: number }>()

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

// 지금 시각 (KST) → "2026-12-11T10:42:00+09:00"
function nowKst(): string {
  return `${new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 19)}+09:00`
}

function toSummaryDtoByStock(stock: MockStock, item: MockItem, warehouse: MockWarehouse) {
  return toSummaryDto({
    stock,
    item,
    warehouse,
    status: toStatus(stock.quantity, item.safetyQuantity),
    lastAdjustedAt: lastAdjustedAt(stock.id),
  })
}

// --- 현장 출고 (IV-10) ---
const FIELD_OUTBOUND_REASONS = ['REPAIR', 'REPLACEMENT', 'INSPECTION', 'OTHER'] as const
const STOCK_INPUT_METHODS = ['BARCODE_SCAN', 'MANUAL'] as const
const FIELD_OUTBOUND_LINE_MAX = 100
const FIELD_OUTBOUND_MEMO_MAX_LENGTH = 200

type FieldOutboundLineBody = { itemId?: unknown; quantity?: unknown; inputMethod?: unknown }
type FieldOutboundBody = { reason?: unknown; memo?: unknown; lines?: unknown }
type FieldOutboundLine = {
  itemId: number
  quantity: number
  inputMethod: (typeof STOCK_INPUT_METHODS)[number]
}

// 멱등 키 -> 처음 처리한 출고 응답 (같은 키 + 같은 내용이면 다시 출고하지 않는다)
const processedFieldOutbounds = new Map<string, { signature: string; response: unknown }>()

// 작업번호 WO-연도-일련번호. 같은 해의 가장 큰 번호 + 1
function nextWorkOrderNumber(createdAt: string): string {
  const prefix = `WO-${createdAt.slice(0, 4)}-`
  const last = mockMovements.reduce((max, movement) => {
    if (!movement.referenceNumber?.startsWith(prefix)) return max
    return Math.max(max, Number(movement.referenceNumber.slice(prefix.length)) || 0)
  }, 0)
  return `${prefix}${String(last + 1).padStart(4, '0')}`
}

// 요청 본문 형식 검사. 통과하면 품목 줄, 아니면 필드 오류 목록
function parseFieldOutboundLines(
  lines: unknown,
): { lines: FieldOutboundLine[] } | { errors: { field: string; message: string }[] } {
  if (!Array.isArray(lines) || lines.length === 0) {
    return { errors: [{ field: 'lines', message: '출고할 부품을 추가해 주세요.' }] }
  }
  if (lines.length > FIELD_OUTBOUND_LINE_MAX) {
    return { errors: [{ field: 'lines', message: '출고 품목은 100개 이하여야 합니다.' }] }
  }
  const errors: { field: string; message: string }[] = []
  const parsed = (lines as FieldOutboundLineBody[]).flatMap((line, index) => {
    const { itemId, quantity, inputMethod } = line ?? {}
    if (!isPositiveInteger(itemId)) {
      errors.push({ field: `lines[${index}].itemId`, message: '부품을 선택해 주세요.' })
    }
    if (!isPositiveInteger(quantity) || quantity > ADJUSTMENT_QUANTITY_MAX) {
      errors.push({
        field: `lines[${index}].quantity`,
        message: '수량은 1 이상 1,000,000 이하여야 합니다.',
      })
    }
    const method = STOCK_INPUT_METHODS.find((candidate) => candidate === inputMethod)
    if (!method) {
      errors.push({ field: `lines[${index}].inputMethod`, message: '등록 방식을 선택해 주세요.' })
    }
    if (!isPositiveInteger(itemId) || !isPositiveInteger(quantity) || !method) return []
    return [{ itemId, quantity, inputMethod: method }]
  })
  return errors.length > 0 ? { errors } : { lines: parsed }
}

export const stockHandlers: AnyHandler[] = [
  // API IV-01 재고 목록
  http.get(`${API_URL}/stocks`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const params = new URL(request.url).searchParams
    const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
    const warehouseIds = params.getAll('warehouseIds').map(Number)
    const status = params.get('status')
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? 10)
    const [sortField = 'itemName', sortDirection = 'asc'] = (
      params.get('sort') ?? 'itemName,asc'
    ).split(',')

    if (keyword.length > 50) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '검색어는 50자 이내로 입력해 주세요')
    }
    if (status !== null && !isStockStatus(status)) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '재고 상태가 올바르지 않습니다')
    }
    if (!PAGE_SIZES.includes(size) || !Number.isInteger(page) || page < 0) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '페이지 조건이 올바르지 않습니다')
    }
    if (
      !isSortField(sortField) ||
      (sortDirection !== 'asc' && sortDirection !== 'desc') ||
      (sortField === 'shortagePriority' && sortDirection !== 'asc')
    ) {
      return errorResponse(400, 'SORT_NOT_ALLOWED', '정렬 조건이 올바르지 않습니다')
    }

    const rows = getScopedRows(user)
    // 권한 밖(또는 비활성) 창고를 하나라도 지정하면 404
    const scopedWarehouseIds = new Set(rows.map((row) => row.warehouse.id))
    const scope = getScopeWarehouseIds(user)
    const isOutOfScope = warehouseIds.some((id) => {
      const warehouse = findMockWarehouse(id)
      return !warehouse || !warehouse.active || (scope !== null && !scope.has(id))
    })
    if (isOutOfScope) {
      return errorResponse(404, 'WAREHOUSE_NOT_FOUND', '창고를 찾을 수 없습니다')
    }

    const filtered = rows
      .filter(
        (row) =>
          (!keyword ||
            row.item.sku.toLowerCase().includes(keyword) ||
            row.item.name.toLowerCase().includes(keyword)) &&
          (warehouseIds.length === 0 || warehouseIds.includes(row.warehouse.id)) &&
          (status === null ||
            (status === 'LOW' ? isShortageStatus(row.status) : row.status === status)) &&
          scopedWarehouseIds.has(row.warehouse.id),
      )
      .sort(compareRows(sortField, sortDirection))

    const totalPages = Math.ceil(filtered.length / size)
    return ok({
      content: filtered.slice(page * size, page * size + size).map(toSummaryDto),
      page,
      size,
      totalElements: filtered.length,
      totalPages,
      hasNext: page + 1 < totalPages,
    })
  }),

  // API IV-02 KPI 집계 (권한 범위 전체)
  http.get(`${API_URL}/stocks/overview`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const rows = getScopedRows(user)
    const stockIds = new Set(rows.map((row) => row.stock.id))
    const since = Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000
    return ok({
      totalSkuCount: new Set(rows.filter((row) => row.item.active).map((row) => row.item.id)).size,
      lowStockCount: rows.filter((row) => isShortageStatus(row.status)).length,
      outOfStockCount: rows.filter((row) => row.status === 'OUT_OF_STOCK').length,
      recentAdjustmentCount: mockMovements.filter(
        (movement) =>
          movement.movementType === 'ADJUST' &&
          stockIds.has(movement.stockId) &&
          new Date(movement.createdAt).getTime() >= since,
      ).length,
    })
  }),

  // API IV-03 부품별 재고 상세 (목록 필터와 관계없이 권한 범위 전체)
  http.get(`${API_URL}/stocks/items/:itemId`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const item = mockItems.find((candidate) => candidate.id === Number(params.itemId))
    if (!item) return errorResponse(404, 'STOCK_ITEM_NOT_FOUND', '부품을 찾을 수 없습니다.')

    const rows = getScopedRows(user)
      .filter((row) => row.item.id === item.id)
      // 권역 창고 먼저, 그 안에서 창고 id 순
      .sort(
        (a, b) =>
          Number(a.warehouse.type !== 'HQ') - Number(b.warehouse.type !== 'HQ') ||
          a.warehouse.id - b.warehouse.id,
      )
    const stockIds = new Set(rows.map((row) => row.stock.id))
    const recentMovements = mockMovements
      .filter((movement) => stockIds.has(movement.stockId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
      .slice(0, 5)
      .map((movement) => ({
        id: movement.id,
        warehouseName: findMockWarehouse(movement.warehouseId)?.name ?? 'unknown',
        movementType: movement.movementType,
        deltaQuantity: movement.deltaQuantity,
        createdAt: movement.createdAt,
      }))

    return ok({
      itemId: item.id,
      itemSku: item.sku,
      itemName: item.name,
      itemActive: item.active,
      categoryPath: categoryPath(item),
      totalCurrentQuantity: rows.reduce((sum, row) => sum + row.stock.quantity, 0),
      // 부품 안전재고 × 창고 행 수
      totalSafetyQuantity: item.safetyQuantity * rows.length,
      warehouses: rows.map((row) => ({
        id: row.stock.id,
        warehouseId: row.warehouse.id,
        warehouseName: row.warehouse.name,
        warehouseType: row.warehouse.type,
        currentQuantity: row.stock.quantity,
        safetyQuantity: row.item.safetyQuantity,
        status: row.status,
      })),
      recentMovements,
    })
  }),

  // 부품 선택 목록 (구매 주문 등록, 지점 발주 등록의 부품 검색). 창고는 모든 역할 필수
  http.get(`${API_URL}/stocks/item-options`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const params = new URL(request.url).searchParams
    const warehouseId = Number(params.get('warehouseId'))
    if (!isPositiveInteger(warehouseId)) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '창고 ID를 입력해 주세요.', [
        { field: 'warehouseId', message: '창고 ID를 입력해 주세요.' },
      ])
    }
    if (isBranchRole(user.role)) {
      if (user.warehouseId === null) {
        return errorResponse(
          404,
          'BRANCH_WAREHOUSE_NOT_FOUND',
          '소속 지점 창고를 찾을 수 없습니다.',
        )
      }
      if (warehouseId !== user.warehouseId) {
        return errorResponse(403, 'WAREHOUSE_ACCESS_DENIED', '소속 지점 창고만 조회할 수 있습니다.')
      }
    }
    const warehouse = findMockWarehouse(warehouseId)
    if (!warehouse || !warehouse.active) {
      return errorResponse(404, 'WAREHOUSE_NOT_FOUND', '창고를 찾을 수 없습니다.')
    }
    return ok(toItemOptionPage(params, warehouse.id))
  }),

  // 재고 조정 모달의 현재고,version. 재고 행이 없으면 0, null
  http.get(`${API_URL}/stocks/current-quantity`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const params = new URL(request.url).searchParams
    const itemId = Number(params.get('itemId'))
    const warehouseId = Number(params.get('warehouseId'))
    if (!isPositiveInteger(itemId) || !isPositiveInteger(warehouseId)) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '부품과 창고를 지정해 주세요')
    }
    const warehouse = findMockWarehouse(warehouseId)
    const scope = getScopeWarehouseIds(user)
    if (!warehouse || (scope !== null && !scope.has(warehouseId))) {
      return errorResponse(404, 'WAREHOUSE_NOT_FOUND', '창고를 찾을 수 없습니다')
    }
    const stock = mockStocks.find(
      (candidate) => candidate.itemId === itemId && candidate.warehouseId === warehouseId,
    )
    return ok({ currentQuantity: stock?.quantity ?? 0, version: stock?.version ?? null })
  }),

  // 재고 조정 (관리자,본사 매니저)
  http.post(`${API_URL}/stocks/adjustments`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (user.role !== ROLE.ADMIN && user.role !== ROLE.HQ_MANAGER) {
      return errorResponse(403, 'FORBIDDEN', '재고를 조정할 권한이 없습니다')
    }
    const idempotencyKey = request.headers.get('Idempotency-Key') ?? ''
    if (!idempotencyKey || idempotencyKey.length > 120) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', 'Idempotency-Key 헤더가 필요합니다')
    }

    const body = (await request.json()) as AdjustmentBody
    const { itemId, warehouseId, adjustmentType, quantity, reason, version } = body
    const memo = typeof body.memo === 'string' ? body.memo : null
    const fieldErrors: { field: string; message: string }[] = []
    if (!ADJUSTMENT_TYPES.some((type) => type === adjustmentType)) {
      fieldErrors.push({ field: 'adjustmentType', message: '조정 유형이 올바르지 않습니다' })
    }
    const minQuantity = adjustmentType === 'SET' ? 0 : 1
    if (
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity < minQuantity ||
      quantity > ADJUSTMENT_QUANTITY_MAX
    ) {
      fieldErrors.push({ field: 'quantity', message: '수량이 올바르지 않습니다' })
    }
    if (!ADJUSTMENT_REASONS.some((code) => code === reason)) {
      fieldErrors.push({ field: 'reason', message: '사유를 선택하세요' })
    }
    if ((memo?.length ?? 0) > 500) {
      fieldErrors.push({ field: 'memo', message: '메모는 500자 이내로 입력하세요' })
    }
    if (reason === 'OTHER' && !memo?.trim()) {
      fieldErrors.push({ field: 'memo', message: '사유가 기타이면 메모를 입력하세요' })
    }
    if (!isPositiveInteger(itemId) || !isPositiveInteger(warehouseId)) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '부품과 창고를 지정해 주세요')
    }
    if (version !== null && typeof version !== 'number') {
      fieldErrors.push({ field: 'version', message: '버전이 올바르지 않습니다' })
    }
    if (fieldErrors.length > 0) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '입력값을 확인해 주세요', fieldErrors)
    }

    const item = mockItems.find((candidate) => candidate.id === itemId)
    if (!item) return errorResponse(404, 'STOCK_ITEM_NOT_FOUND', '부품을 찾을 수 없습니다.')
    const warehouse = findMockWarehouse(warehouseId)
    if (!warehouse) return errorResponse(404, 'WAREHOUSE_NOT_FOUND', '창고를 찾을 수 없습니다')
    if (!item.active) {
      return errorResponse(409, 'STOCK_ITEM_INACTIVE', '비활성 부품의 재고는 변경할 수 없습니다.')
    }
    if (!warehouse.active) {
      return errorResponse(
        409,
        'STOCK_WAREHOUSE_INACTIVE',
        '비활성 창고의 재고는 변경할 수 없습니다.',
      )
    }

    // 같은 키 재시도: 같은 조정이면 다시 조정하지 않고 최신 재고를, 다른 조정이면 409
    const signature = JSON.stringify([
      user.id,
      itemId,
      warehouseId,
      adjustmentType,
      quantity,
      reason,
      memo,
    ])
    const processed = processedAdjustments.get(idempotencyKey)
    if (processed) {
      if (processed.signature !== signature) {
        return errorResponse(
          409,
          'IDEMPOTENCY_KEY_REUSED',
          '같은 요청 키로 다른 내용의 요청이 이미 처리되었습니다.',
        )
      }
      const stock = mockStocks.find((candidate) => candidate.id === processed.stockId)
      if (stock) return ok(toSummaryDtoByStock(stock, item, warehouse), 201)
    }

    const existing = mockStocks.find(
      (candidate) => candidate.itemId === itemId && candidate.warehouseId === warehouseId,
    )
    if ((existing?.version ?? null) !== version) {
      return errorResponse(
        409,
        'STOCK_VERSION_CONFLICT',
        '다른 사용자가 먼저 재고를 조정했습니다. 현재고를 다시 조회해 주세요.',
      )
    }
    const previous = existing?.quantity ?? 0
    const amount = quantity as number
    const next =
      adjustmentType === 'INCREASE'
        ? previous + amount
        : adjustmentType === 'DECREASE'
          ? previous - amount
          : amount
    if (next < 0) {
      return errorResponse(
        400,
        'STOCK_QUANTITY_OUT_OF_RANGE',
        '변경 후 재고가 0보다 작거나 허용 범위를 벗어납니다.',
      )
    }
    if (next === previous) {
      return errorResponse(
        409,
        'STOCK_ADJUSTMENT_NO_CHANGE',
        '현재 재고와 같은 수량으로는 조정할 수 없습니다.',
      )
    }

    const stock: MockStock = existing ?? {
      id: Math.max(...mockStocks.map((candidate) => candidate.id)) + 1,
      itemId,
      warehouseId,
      quantity: 0,
      version: 0,
    }
    if (!existing) mockStocks.push(stock)
    stock.quantity = next
    stock.version += 1
    const createdAt = nowKst()
    mockMovements.push({
      id: Math.max(...mockMovements.map((movement) => movement.id)) + 1,
      stockId: stock.id,
      itemId,
      warehouseId,
      movementType: 'ADJUST',
      deltaQuantity: next - previous,
      previousQuantity: previous,
      newQuantity: next,
      referenceType: 'MANUAL_ADJUSTMENT',
      referenceId: null,
      referenceNumber: toAdjustmentNumber(
        createdAt,
        mockMovements.filter((movement) => movement.referenceType === 'MANUAL_ADJUSTMENT').length +
          1,
      ),
      reason: reason as string,
      memo: memo?.trim() || null,
      actorUserId: user.id,
      inputMethod: null,
      unitPrice: null,
      createdAt,
    })
    processedAdjustments.set(idempotencyKey, { signature, stockId: stock.id })
    return ok(toSummaryDtoByStock(stock, item, warehouse), 201)
  }),

  // API IV-10 현장 출고 등록 (지점 역할). 품목 하나라도 재고가 부족하면 아무것도 출고하지 않는다
  http.post(`${API_URL}/stocks/field-outbounds`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!isBranchRole(user.role)) {
      return errorResponse(403, 'ACCESS_DENIED', '현장 출고는 지점 사용자만 등록할 수 있습니다.')
    }
    const idempotencyKey = request.headers.get('Idempotency-Key') ?? ''
    if (!idempotencyKey.trim() || idempotencyKey.length > 120) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', 'Idempotency-Key 헤더가 필요합니다')
    }

    const body = (await request.json()) as FieldOutboundBody
    const reason = FIELD_OUTBOUND_REASONS.find((candidate) => candidate === body.reason)
    const memo = typeof body.memo === 'string' ? body.memo : null
    const parsed = parseFieldOutboundLines(body.lines)
    const fieldErrors = 'errors' in parsed ? [...parsed.errors] : []
    if (!reason) fieldErrors.push({ field: 'reason', message: '출고 사유를 선택해 주세요.' })
    if ((memo?.length ?? 0) > FIELD_OUTBOUND_MEMO_MAX_LENGTH) {
      fieldErrors.push({ field: 'memo', message: '메모는 200자 이하여야 합니다.' })
    }
    if (!reason || 'errors' in parsed || fieldErrors.length > 0) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '입력값을 확인해 주세요', fieldErrors)
    }
    const { lines } = parsed
    if (reason === 'OTHER' && !memo?.trim()) {
      return errorResponse(
        400,
        'FIELD_OUTBOUND_MEMO_REQUIRED',
        '사유가 기타이면 메모를 입력해 주세요.',
      )
    }
    if (new Set(lines.map((line) => line.itemId)).size !== lines.length) {
      return errorResponse(
        400,
        'FIELD_OUTBOUND_ITEM_DUPLICATED',
        '같은 부품이 여러 줄에 있습니다. 한 줄로 합쳐 주세요.',
      )
    }

    const warehouse = findMockMyWarehouse(user)
    if (!warehouse) {
      return errorResponse(404, 'BRANCH_WAREHOUSE_NOT_FOUND', '소속 지점 창고를 찾을 수 없습니다.')
    }
    if (!warehouse.active) {
      return errorResponse(409, 'STOCK_WAREHOUSE_INACTIVE', '비활성 창고에서는 출고할 수 없습니다.')
    }

    // 같은 키 재시도: 품목 순서와 관계없이 같은 내용이면 처음 결과를, 다르면 409
    const signature = JSON.stringify([
      user.id,
      reason,
      memo?.trim() || null,
      [...lines].sort((a, b) => a.itemId - b.itemId),
    ])
    const processed = processedFieldOutbounds.get(idempotencyKey)
    if (processed) {
      if (processed.signature !== signature) {
        return errorResponse(
          409,
          'IDEMPOTENCY_KEY_REUSED',
          '같은 요청 키로 다른 내용의 요청이 이미 처리되었습니다.',
        )
      }
      return ok(processed.response, 201)
    }

    const targets = []
    for (const line of lines) {
      const item = mockItems.find((candidate) => candidate.id === line.itemId)
      if (!item) return errorResponse(404, 'STOCK_ITEM_NOT_FOUND', '부품을 찾을 수 없습니다.')
      if (!item.active) {
        return errorResponse(409, 'STOCK_ITEM_INACTIVE', `비활성 부품입니다: ${item.name}`)
      }
      const stock = mockStocks.find(
        (candidate) => candidate.itemId === item.id && candidate.warehouseId === warehouse.id,
      )
      targets.push({ line, item, stock })
    }

    // 부족한 품목을 모두 모아 lines[i].quantity로 알려 준다
    const shortages = targets.flatMap(({ line, item, stock }, index) => {
      const available = stock?.quantity ?? 0
      if (line.quantity <= available) return []
      return [
        {
          field: `lines[${index}].quantity`,
          message: `${item.name}의 가용 재고가 부족합니다. (가용 ${available})`,
        },
      ]
    })
    if (shortages.length > 0) {
      return errorResponse(
        409,
        'STOCK_INSUFFICIENT',
        '가용 재고가 부족한 부품이 있습니다.',
        shortages,
      )
    }

    const createdAt = nowKst()
    const referenceNumber = nextWorkOrderNumber(createdAt)
    const isAmountVisible = user.role === ROLE.BRANCH_MANAGER
    const responseLines = targets.map(({ line, item, stock }) => {
      // 부족 검사를 통과했으므로 재고 행이 있다
      const target = stock as MockStock
      const previousQuantity = target.quantity
      target.quantity -= line.quantity
      target.version += 1
      const movementId = Math.max(...mockMovements.map((movement) => movement.id)) + 1
      mockMovements.push({
        id: movementId,
        stockId: target.id,
        itemId: item.id,
        warehouseId: warehouse.id,
        movementType: 'FIELD_OUTBOUND',
        deltaQuantity: -line.quantity,
        previousQuantity,
        newQuantity: target.quantity,
        referenceType: 'FIELD_OUTBOUND',
        referenceId: null,
        referenceNumber,
        reason,
        memo: memo?.trim() || null,
        actorUserId: user.id,
        inputMethod: line.inputMethod,
        unitPrice: item.unitPrice,
        createdAt,
      })
      return {
        movementId,
        stockId: target.id,
        itemId: item.id,
        itemSku: item.sku,
        itemName: item.name,
        unit: item.unit,
        inputMethod: line.inputMethod,
        quantity: line.quantity,
        previousQuantity,
        newQuantity: target.quantity,
        safetyQuantity: item.safetyQuantity,
        // 지점 직원은 금액 필드를 아예 빼고 준다
        ...(isAmountVisible && {
          unitPrice: item.unitPrice,
          lineAmount: item.unitPrice * line.quantity,
        }),
      }
    })
    const response = {
      referenceNumber,
      warehouseId: warehouse.id,
      actorUserId: user.id,
      createdAt,
      reason,
      memo: memo?.trim() || null,
      lines: responseLines,
      totalQuantity: lines.reduce((sum, line) => sum + line.quantity, 0),
      ...(isAmountVisible && {
        totalAmount: responseLines.reduce((sum, line) => sum + (line.lineAmount ?? 0), 0),
      }),
    }
    processedFieldOutbounds.set(idempotencyKey, { signature, response })
    return ok(response, 201)
  }),
]
