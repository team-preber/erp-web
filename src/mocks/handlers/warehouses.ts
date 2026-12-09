import { delay, type AnyHandler } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { mockWarehouses, toWarehouseSummaryDto } from '@/mocks/data/warehouses'
import { API_URL, errorResponse, getRequestUser } from '@/mocks/mockUtils'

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
]
