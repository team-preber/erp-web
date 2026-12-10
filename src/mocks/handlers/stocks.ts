import { delay, type AnyHandler } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { findMockCategory, mockItems, type MockItem } from '@/mocks/data/items'
import { mockMovements, mockStocks, type MockStock } from '@/mocks/data/stocks'
import { findMockMyWarehouse, findMockWarehouse, type MockWarehouse } from '@/mocks/data/warehouses'
import { API_URL, errorResponse, getRequestUser } from '@/mocks/mockUtils'
import { isBranchRole } from '@/shared/auth/permissions'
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
          (status === null || row.status === status) &&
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
  // TODO(윤서): 응답 필드명은 IV-02 명세 원문과 다시 맞춰 보기
  http.get(`${API_URL}/stocks/overview`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const rows = getScopedRows(user)
    const stockIds = new Set(rows.map((row) => row.stock.id))
    const since = Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000
    return ok({
      totalSkuCount: new Set(rows.filter((row) => row.item.active).map((row) => row.item.id)).size,
      lowStockCount: rows.filter((row) => row.status === 'LOW').length,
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
    if (!item) return errorResponse(404, 'ITEM_NOT_FOUND', '부품을 찾을 수 없습니다')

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
]
