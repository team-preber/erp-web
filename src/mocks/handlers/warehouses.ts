import { delay, type AnyHandler } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { ROLE, type Role } from '@/shared/auth/permissions'
import {
  findMockMyWarehouse,
  findMockWarehouse,
  MOCK_WAREHOUSE_IDS_WITH_OPEN_ORDERS,
  mockWarehouses,
  nextMockWarehouseCode,
  nextMockWarehouseId,
  toWarehouseDetailDto,
  toWarehouseSummaryDto,
  type MockWarehouse,
} from '@/mocks/data/warehouses'
import { API_URL, errorResponse, getRequestUser } from '@/mocks/mockUtils'

type WarehouseBody = {
  name?: string
  type?: string
  supplyWarehouseId?: number | null
  address?: string | null
}

// 창고 쓰기 권한: 관리자, 본사 매니저
function canWriteWarehouse(role: Role): boolean {
  return role === ROLE.ADMIN || role === ROLE.HQ_MANAGER
}

// 입력 검증 (400 INVALID_INPUT_VALUE) -> 통과하면 null
function validateBody(body: WarehouseBody) {
  const name = body.name?.trim() ?? ''
  if (!name || name.length > 50) return '창고명은 1~50자로 입력해 주세요'
  if (body.type !== 'HQ' && body.type !== 'BRANCH') return '창고 유형을 확인해 주세요'
  if ((body.address ?? '').length > 200) return '주소는 200자 이내로 입력해 주세요'
  return null
}

// 소속 권역 검증 -> 통과하면 null, 아니면 에러 응답
function checkSupplyWarehouse(body: WarehouseBody, selfId: number | null) {
  if (body.type === 'HQ') {
    if (body.supplyWarehouseId !== null && body.supplyWarehouseId !== undefined) {
      return errorResponse(
        400,
        'INVALID_SUPPLY_WAREHOUSE',
        '권역 창고는 소속 권역을 지정할 수 없습니다',
      )
    }
    return null
  }
  const supplyId = body.supplyWarehouseId
  if (!supplyId || supplyId <= 0) {
    return errorResponse(400, 'INVALID_SUPPLY_WAREHOUSE', '소속 권역 창고를 선택해 주세요')
  }
  const supply = findMockWarehouse(supplyId)
  if (!supply) {
    return errorResponse(400, 'SUPPLY_WAREHOUSE_NOT_FOUND', '담당 공급 창고를 찾을 수 없습니다.')
  }
  if (supply.type !== 'HQ' || supply.id === selfId) {
    return errorResponse(400, 'INVALID_SUPPLY_WAREHOUSE', '소속 권역 창고가 올바르지 않습니다')
  }
  if (!supply.active) {
    return errorResponse(
      409,
      'SUPPLY_WAREHOUSE_INACTIVE',
      '비활성 권역 창고는 소속 권역으로 지정할 수 없습니다',
    )
  }
  return null
}

function hasActiveBranches(warehouse: MockWarehouse) {
  return mockWarehouses.some((branch) => branch.supplyWarehouseId === warehouse.id && branch.active)
}

type SummaryDto = ReturnType<typeof toWarehouseSummaryDto>

// 정렬 가능 필드
const SORTABLE_FIELDS = ['code', 'name', 'active'] as const
type SortField = (typeof SORTABLE_FIELDS)[number]

function isSortField(value: string): value is SortField {
  return SORTABLE_FIELDS.some((field) => field === value)
}

function ok(data: unknown, status = 200) {
  return HttpResponse.json({ status, data }, { status })
}

function compareWarehouses(field: SortField, direction: 'asc' | 'desc') {
  return (a: SummaryDto, b: SummaryDto) => {
    const result =
      field === 'active'
        ? Number(a.active) - Number(b.active)
        : a[field].localeCompare(b[field], 'ko')
    // 동률이면 id 오름차순
    return (direction === 'asc' ? result : -result) || a.id - b.id
  }
}

export const warehouseHandlers: AnyHandler[] = [
  // 창고 목록
  http.get(`${API_URL}/warehouses`, async ({ request }) => {
    await delay()
    if (!getRequestUser(request))
      return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const params = new URL(request.url).searchParams
    const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
    const type = params.get('type')
    const active = params.get('active')
    const supplyWarehouseId = params.get('supplyWarehouseId')
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? 10)
    const [sortField = 'code', sortDirection = 'asc'] = (params.get('sort') ?? 'code,asc').split(
      ',',
    )

    if (type !== null && type !== 'HQ' && type !== 'BRANCH') {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '창고 유형이 올바르지 않습니다')
    }
    if (!isSortField(sortField) || (sortDirection !== 'asc' && sortDirection !== 'desc')) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '정렬 조건이 올바르지 않습니다')
    }

    const filtered = mockWarehouses
      .map(toWarehouseSummaryDto)
      .filter(
        (warehouse) =>
          (!keyword ||
            warehouse.name.toLowerCase().includes(keyword) ||
            warehouse.code.toLowerCase().includes(keyword)) &&
          (type === null || warehouse.type === type) &&
          (active === null || String(warehouse.active) === active) &&
          (supplyWarehouseId === null || warehouse.supplyWarehouseId === Number(supplyWarehouseId)),
      )
      .sort(compareWarehouses(sortField, sortDirection))

    const totalPages = Math.ceil(filtered.length / size)
    return ok({
      content: filtered.slice(page * size, page * size + size),
      page,
      size,
      totalElements: filtered.length,
      totalPages,
      hasNext: page + 1 < totalPages,
    })
  }),

  // WH-06 내 소속 창고 (지점 역할). /warehouses/:warehouseId보다 먼저 둔다
  http.get(`${API_URL}/warehouses/me`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const mine = findMockMyWarehouse(user)
    if (!mine) return errorResponse(404, 'WAREHOUSE_NOT_FOUND', '소속 창고를 찾을 수 없습니다')
    return ok(toWarehouseSummaryDto(mine))
  }),

  // WH-02 창고 상세 (비활성도 조회 가능)
  http.get(`${API_URL}/warehouses/:warehouseId`, async ({ request, params }) => {
    await delay()
    if (!getRequestUser(request))
      return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const warehouse = findMockWarehouse(Number(params.warehouseId))
    if (!warehouse) return errorResponse(404, 'WAREHOUSE_NOT_FOUND', '창고를 찾을 수 없습니다')
    return ok(toWarehouseDetailDto(warehouse))
  }),

  // WH-03 창고 등록. 창고코드는 유형에 맞게 서버가 만든다 (팀 결정 2026-12-09)
  http.post(`${API_URL}/warehouses`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canWriteWarehouse(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const body = (await request.json()) as WarehouseBody
    const invalid = validateBody(body)
    if (invalid) return errorResponse(400, 'INVALID_INPUT_VALUE', invalid)
    const supplyError = checkSupplyWarehouse(body, null)
    if (supplyError) return supplyError
    const type = body.type === 'HQ' ? 'HQ' : 'BRANCH'
    const created: MockWarehouse = {
      id: nextMockWarehouseId(),
      code: nextMockWarehouseCode(type),
      name: body.name?.trim() ?? '',
      type,
      supplyWarehouseId: type === 'HQ' ? null : (body.supplyWarehouseId ?? null),
      address: body.address?.trim() || null,
      active: true,
    }
    mockWarehouses.push(created)
    return ok(toWarehouseSummaryDto(created), 201)
  }),

  // WH-04 창고 수정. 코드 · 활성 상태는 바꾸지 않는다
  http.put(`${API_URL}/warehouses/:warehouseId`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canWriteWarehouse(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const warehouse = findMockWarehouse(Number(params.warehouseId))
    if (!warehouse) return errorResponse(404, 'WAREHOUSE_NOT_FOUND', '창고를 찾을 수 없습니다')
    const body = (await request.json()) as WarehouseBody
    const invalid = validateBody(body)
    if (invalid) return errorResponse(400, 'INVALID_INPUT_VALUE', invalid)
    // 유형(권역 ↔ 지점)은 등록 후 바꿀 수 없다
    if (body.type !== warehouse.type) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '창고 유형은 바꿀 수 없습니다')
    }
    const type = warehouse.type
    const supplyError = checkSupplyWarehouse(body, warehouse.id)
    if (supplyError) return supplyError
    warehouse.name = body.name?.trim() ?? warehouse.name
    warehouse.type = type
    warehouse.supplyWarehouseId = type === 'HQ' ? null : (body.supplyWarehouseId ?? null)
    warehouse.address = body.address?.trim() || null
    return ok(toWarehouseSummaryDto(warehouse))
  }),

  // WH-05 활성 상태 변경. 같은 상태로 다시 보내도 200
  http.patch(`${API_URL}/warehouses/:warehouseId/status`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canWriteWarehouse(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const warehouse = findMockWarehouse(Number(params.warehouseId))
    if (!warehouse) return errorResponse(404, 'WAREHOUSE_NOT_FOUND', '창고를 찾을 수 없습니다')
    const { active } = (await request.json()) as { active: boolean }
    if (active === warehouse.active) return ok(toWarehouseSummaryDto(warehouse))

    if (!active) {
      // 재고가 남아 있어도 비활성화할 수 있다. 진행 중인 주문이 있으면 막는다
      if (MOCK_WAREHOUSE_IDS_WITH_OPEN_ORDERS.has(warehouse.id)) {
        return errorResponse(
          409,
          'WAREHOUSE_HAS_IN_PROGRESS_PURCHASE_ORDERS',
          '진행 중인 주문이 존재하는 창고는 비활성화할 수 없습니다.',
        )
      }
      if (warehouse.type === 'HQ' && hasActiveBranches(warehouse)) {
        return errorResponse(
          409,
          'WAREHOUSE_HAS_ACTIVE_BRANCHES',
          '활성 지점이 소속된 권역 창고는 비활성화할 수 없습니다.',
        )
      }
      const otherActiveHq = mockWarehouses.some(
        (other) => other.type === 'HQ' && other.active && other.id !== warehouse.id,
      )
      if (warehouse.type === 'HQ' && !otherActiveHq) {
        return errorResponse(
          409,
          'LAST_ACTIVE_HQ_WAREHOUSE',
          '마지막 활성 권역 창고는 비활성화할 수 없습니다.',
        )
      }
    } else if (warehouse.type === 'BRANCH') {
      // 재활성화 시 소속 권역이 활성인지 다시 확인한다
      const supply =
        warehouse.supplyWarehouseId === null
          ? undefined
          : findMockWarehouse(warehouse.supplyWarehouseId)
      if (!supply?.active) {
        return errorResponse(
          409,
          'SUPPLY_WAREHOUSE_INACTIVE',
          '소속 권역 창고가 비활성 상태라 다시 활성화할 수 없습니다.',
        )
      }
    }
    warehouse.active = active
    return ok(toWarehouseSummaryDto(warehouse))
  }),
]
