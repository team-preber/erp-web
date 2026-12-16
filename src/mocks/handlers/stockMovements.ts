import { delay, type AnyHandler } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { mockItems } from '@/mocks/data/items'
import { mockMovements, type MockMovement, type MockMovementType } from '@/mocks/data/stocks'
import { findMockUserById, type MockUser } from '@/mocks/data/users'
import { findMockMyWarehouse, findMockWarehouse } from '@/mocks/data/warehouses'
import { API_URL, errorResponse, getRequestUser } from '@/mocks/mockUtils'
import { isBranchRole, ROLE } from '@/shared/auth/permissions'

const MOVEMENT_TYPES: readonly MockMovementType[] = [
  'INBOUND',
  'OUTBOUND',
  'FIELD_OUTBOUND',
  'ADJUST',
]
const SORTABLE_FIELDS = [
  'createdAt',
  'itemName',
  'warehouseName',
  'movementType',
  'deltaQuantity',
] as const
type SortField = (typeof SORTABLE_FIELDS)[number]
const PAGE_SIZES = [10, 20, 50]
const MAX_DAYS = 365
const DAY_MS = 24 * 60 * 60 * 1000

function ok(data: unknown, status = 200) {
  return HttpResponse.json({ status, data }, { status })
}

function isSortField(value: string): value is SortField {
  return SORTABLE_FIELDS.some((field) => field === value)
}

function isDate(value: string | null): value is string {
  return value !== null && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

// KST 날짜 (createdAt 문자열 앞 10자리가 KST 날짜)
function dayOf(movement: MockMovement): string {
  return movement.createdAt.slice(0, 10)
}

// 지점 역할은 소속 지점 창고만 (과거 이력 포함). 소속을 못 찾으면 빈 범위
function canSee(user: MockUser, movement: MockMovement): boolean {
  if (!isBranchRole(user.role)) return true
  return findMockMyWarehouse(user)?.id === movement.warehouseId
}

// StockMovementSummaryResponse (목록)
function toDto(movement: MockMovement) {
  const item = mockItems.find((candidate) => candidate.id === movement.itemId)
  return {
    id: movement.id,
    itemSku: item?.sku ?? 'unknown',
    itemName: item?.name ?? 'unknown',
    warehouseName: findMockWarehouse(movement.warehouseId)?.name ?? 'unknown',
    movementType: movement.movementType,
    deltaQuantity: movement.deltaQuantity,
    referenceNumber: movement.referenceNumber,
    createdAt: movement.createdAt,
  }
}

function compareMovements(field: SortField, direction: 'asc' | 'desc') {
  const sign = direction === 'asc' ? 1 : -1
  return (a: ReturnType<typeof toDto>, b: ReturnType<typeof toDto>): number => {
    // 동률은 id ASC (일시 내림차순만 id DESC)
    const byId = field === 'createdAt' ? sign * (a.id - b.id) : a.id - b.id
    switch (field) {
      case 'createdAt':
        return sign * a.createdAt.localeCompare(b.createdAt) || byId
      case 'itemName':
        return sign * a.itemName.localeCompare(b.itemName, 'ko') || byId
      case 'warehouseName':
        return sign * a.warehouseName.localeCompare(b.warehouseName, 'ko') || byId
      case 'movementType':
        return sign * a.movementType.localeCompare(b.movementType) || byId
      case 'deltaQuantity':
        return sign * (a.deltaQuantity - b.deltaQuantity) || byId
    }
  }
}

export const stockMovementHandlers: AnyHandler[] = [
  // 재고 이력 목록 (비활성 창고,부품 이력 포함)
  http.get(`${API_URL}/stock-movements`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const params = new URL(request.url).searchParams
    const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
    const itemId = params.get('itemId')
    const warehouseId = params.get('warehouseId')
    const warehouseType = params.get('warehouseType')
    const movementTypes = params.getAll('movementTypes')
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? 10)
    const [sortField = 'createdAt', sortDirection = 'desc'] = (
      params.get('sort') ?? 'createdAt,desc'
    ).split(',')

    if (keyword.length > 50) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '검색어는 50자 이내로 입력해 주세요')
    }
    if (movementTypes.some((type) => !MOVEMENT_TYPES.some((allowed) => allowed === type))) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '이동 유형이 올바르지 않습니다')
    }
    if (!PAGE_SIZES.includes(size) || !Number.isInteger(page) || page < 0) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '페이지 조건이 올바르지 않습니다')
    }
    if (!isSortField(sortField) || (sortDirection !== 'asc' && sortDirection !== 'desc')) {
      return errorResponse(400, 'SORT_NOT_ALLOWED', '정렬 조건이 올바르지 않습니다')
    }
    if (itemId !== null && !/^[1-9]\d*$/.test(itemId)) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '부품 조건이 올바르지 않습니다')
    }
    if (warehouseType !== null && isBranchRole(user.role)) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '창고 구분은 지정할 수 없습니다')
    }

    // 기간: 둘 다 생략하면 오늘 포함 30일, 하나만 주면 400, 역전,365일 초과 400
    let startDate = params.get('startDate')
    let endDate = params.get('endDate')
    if (startDate === null && endDate === null) {
      const today = new Date(Date.now() + 9 * 60 * 60 * 1000)
      endDate = today.toISOString().slice(0, 10)
      startDate = new Date(today.getTime() - 29 * DAY_MS).toISOString().slice(0, 10)
    }
    if (!isDate(startDate) || !isDate(endDate)) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '조회 기간이 올바르지 않습니다')
    }
    const days = (Date.parse(endDate) - Date.parse(startDate)) / DAY_MS + 1
    if (days < 1 || days > MAX_DAYS) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '조회 기간은 최대 365일입니다')
    }

    // 소속 외 창고를 지정하면 404
    if (warehouseId !== null) {
      const warehouse = findMockWarehouse(Number(warehouseId))
      const mine = findMockMyWarehouse(user)
      if (!warehouse || (isBranchRole(user.role) && mine?.id !== warehouse.id)) {
        return errorResponse(404, 'WAREHOUSE_NOT_FOUND', '창고를 찾을 수 없습니다')
      }
    }

    const filtered = mockMovements
      .filter((movement) => {
        if (!canSee(user, movement)) return false
        const day = dayOf(movement)
        if (day < startDate || day > endDate) return false
        if (itemId !== null && movement.itemId !== Number(itemId)) return false
        if (warehouseId !== null && movement.warehouseId !== Number(warehouseId)) return false
        if (
          warehouseType !== null &&
          findMockWarehouse(movement.warehouseId)?.type !== warehouseType
        ) {
          return false
        }
        // 출고 필터는 현장 출고까지 포함
        if (
          movementTypes.length > 0 &&
          !movementTypes.some(
            (type) =>
              type === movement.movementType ||
              (type === 'OUTBOUND' && movement.movementType === 'FIELD_OUTBOUND'),
          )
        ) {
          return false
        }
        return true
      })
      .map(toDto)
      .filter(
        (dto) =>
          !keyword ||
          dto.itemSku.toLowerCase().includes(keyword) ||
          dto.itemName.toLowerCase().includes(keyword),
      )
      .sort(compareMovements(sortField, sortDirection))

    // 일시 정렬이면 날짜별 전체 건수 (페이지와 관계없이)
    const dayCounts = new Map<string, number>()
    filtered.forEach((dto) => {
      const day = dto.createdAt.slice(0, 10)
      dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1)
    })
    const isDateSort = sortField === 'createdAt'
    const totalPages = Math.ceil(filtered.length / size)
    return ok({
      content: filtered.slice(page * size, page * size + size).map((dto) => ({
        ...dto,
        dayMovementCount: isDateSort ? (dayCounts.get(dto.createdAt.slice(0, 10)) ?? 0) : null,
      })),
      page,
      size,
      totalElements: filtered.length,
      totalPages,
      hasNext: page + 1 < totalPages,
    })
  }),

  // 재고 이동 상세 (지점 직원은 단가,금액 키 자체를 뺀다)
  http.get(`${API_URL}/stock-movements/:movementId`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const movement = mockMovements.find((candidate) => candidate.id === Number(params.movementId))
    if (!movement || !canSee(user, movement)) {
      return errorResponse(404, 'STOCK_MOVEMENT_NOT_FOUND', '재고 이동 이력을 찾을 수 없습니다')
    }
    const item = mockItems.find((candidate) => candidate.id === movement.itemId)
    const actor = findMockUserById(movement.actorUserId)
    const isFieldOutbound = movement.movementType === 'FIELD_OUTBOUND'
    const amount = {
      unitPrice: isFieldOutbound ? movement.unitPrice : null,
      totalAmount:
        isFieldOutbound && movement.unitPrice !== null
          ? Math.abs(movement.deltaQuantity) * movement.unitPrice
          : null,
    }
    // StockMovementResponse (작업자 id는 응답에 넣지 않는다)
    return ok({
      id: movement.id,
      itemSku: item?.sku ?? 'unknown',
      itemName: item?.name ?? 'unknown',
      unit: item?.unit ?? 'EA',
      warehouseName: findMockWarehouse(movement.warehouseId)?.name ?? 'unknown',
      movementType: movement.movementType,
      deltaQuantity: movement.deltaQuantity,
      referenceType: movement.referenceType,
      referenceId: movement.referenceId,
      referenceNumber: movement.referenceNumber,
      reason: movement.reason,
      memo: movement.memo,
      actorEmployeeNumber: actor?.employeeNumber ?? null,
      actorName: actor?.name ?? null,
      createdAt: movement.createdAt,
      inputMethod: movement.inputMethod,
      ...(user.role === ROLE.BRANCH_STAFF ? {} : amount),
    })
  }),
]
