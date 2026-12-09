import { delay, type AnyHandler } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { isHqRole, ROLE, type Role } from '@/shared/auth/permissions'
import {
  findMockCategory,
  MOCK_ITEM_IDS_IN_USE,
  mockCategories,
  mockItems,
  toCategoryDto,
  toItemDto,
  type MockItem,
} from '@/mocks/data/items'
import { API_URL, errorResponse, getRequestUser } from '@/mocks/mockUtils'

type ItemDtoShape = ReturnType<typeof toItemDto>
type StatusBody = { active: boolean }
type ItemBody = {
  sku?: string
  name: string
  categoryId: number
  barcode: string | null
  description: string | null
  unit: string
  defaultSafetyQuantity: number
  unitPrice: number
}

// 화면 명세 IM-02 결정 단위 (API enum에 M 추가 요청 상태)
const UNITS = ['EA', 'BOX', 'SET', 'KG', 'M', 'L']

function canWriteItem(role: Role): boolean {
  return role === ROLE.ADMIN || isHqRole(role)
}

/** 공통 400 검증. 통과하면 null */
function validateItemBody(body: ItemBody) {
  if (!body.name?.trim() || body.name.trim().length > 100) return '부품명을 확인해 주세요'
  if (!UNITS.includes(body.unit)) return '단위를 확인해 주세요'
  if (!Number.isInteger(body.defaultSafetyQuantity) || body.defaultSafetyQuantity < 0) {
    return '안전재고는 0 이상이어야 합니다'
  }
  if (!Number.isInteger(body.unitPrice) || body.unitPrice < 0) return '단가는 0 이상이어야 합니다'
  return null
}

const SORTABLE_FIELDS = [
  'name',
  'sku',
  'categoryName',
  'unit',
  'defaultSafetyQuantity',
  'active',
  'createdAt',
  'updatedAt',
  'unitPrice',
] as const

type SortField = (typeof SORTABLE_FIELDS)[number]

function isSortField(value: string): value is SortField {
  return SORTABLE_FIELDS.some((field) => field === value)
}

function ok(data: unknown, status = 200) {
  return HttpResponse.json({ status, data }, { status })
}

// 분류 정렬은 대분류명 → 중분류명
function sortValue(item: ItemDtoShape, field: SortField): string | number {
  if (field === 'categoryName') return item.categoryPath.join(' ')
  if (field === 'active') return item.active ? 1 : 0
  return item[field]
}

function compareItems(field: SortField, direction: 'asc' | 'desc') {
  return (a: ItemDtoShape, b: ItemDtoShape) => {
    const x = sortValue(a, field)
    const y = sortValue(b, field)
    const result =
      typeof x === 'number' && typeof y === 'number'
        ? x - y
        : String(x).localeCompare(String(y), 'ko')
    // 동률이면 id 오름차순
    return (direction === 'asc' ? result : -result) || a.id - b.id
  }
}

export const itemHandlers: AnyHandler[] = [
  http.get(`${API_URL}/categories`, async ({ request }) => {
    await delay()
    if (!getRequestUser(request))
      return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const parentParam = new URL(request.url).searchParams.get('parentCategoryId')
    if (!parentParam) {
      return ok(
        mockCategories.filter((category) => category.parentCategoryId === null).map(toCategoryDto),
      )
    }
    const parentId = Number(parentParam)
    if (!findMockCategory(parentId)) {
      return errorResponse(404, 'CATEGORY_NOT_FOUND', '분류를 찾을 수 없습니다')
    }
    return ok(
      mockCategories
        .filter((category) => category.parentCategoryId === parentId)
        .map(toCategoryDto),
    )
  }),

  // 부품 목록
  http.get(`${API_URL}/items`, async ({ request }) => {
    await delay()
    if (!getRequestUser(request))
      return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const params = new URL(request.url).searchParams
    const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
    const categoryId = Number(params.get('categoryId') ?? 0)
    const active = params.get('active')
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? 20)
    const [sortField = 'name', sortDirection = 'asc'] = (params.get('sort') ?? 'name,asc').split(
      ',',
    )

    if (!isSortField(sortField) || (sortDirection !== 'asc' && sortDirection !== 'desc')) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '정렬 조건이 올바르지 않습니다')
    }

    const filtered = mockItems
      .map(toItemDto)
      .filter(
        (item) =>
          (!keyword ||
            item.name.toLowerCase().includes(keyword) ||
            item.sku.toLowerCase().includes(keyword)) &&
          // 해당 분류와 하위 분류 포함
          (!categoryId || item.categoryId === categoryId || item.rootCategoryId === categoryId) &&
          (active === null || String(item.active) === active),
      )
      .sort(compareItems(sortField, sortDirection))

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

  // IM-02 부품 상세
  http.get(`${API_URL}/items/:itemId`, async ({ request, params }) => {
    await delay()
    if (!getRequestUser(request))
      return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    const item = mockItems.find((candidate) => candidate.id === Number(params.itemId))
    if (!item) return errorResponse(404, 'ITEM_NOT_FOUND', '부품을 찾을 수 없습니다')
    return ok(toItemDto(item))
  }),

  // IM-05 활성 상태 변경
  http.patch(`${API_URL}/items/:itemId/status`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canWriteItem(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const item = mockItems.find((candidate) => candidate.id === Number(params.itemId))
    if (!item) return errorResponse(404, 'ITEM_NOT_FOUND', '부품을 찾을 수 없습니다')
    const body = (await request.json()) as StatusBody
    item.active = body.active
    item.updatedAt = new Date().toISOString()
    return ok(toItemDto(item))
  }),

  // IM-03 부품 등록
  http.post(`${API_URL}/items`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canWriteItem(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const body = (await request.json()) as ItemBody
    const sku = body.sku ?? ''
    if (!/^[A-Z0-9-]{1,20}$/.test(sku)) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '잘못된 입력 값입니다.', [
        { field: 'sku', message: '영문 대문자·숫자·하이픈만 20자 이내로 입력해 주세요' },
      ])
    }
    const invalid = validateItemBody(body)
    if (invalid) return errorResponse(400, 'INVALID_INPUT_VALUE', invalid)
    if (!findMockCategory(body.categoryId)) {
      return errorResponse(404, 'CATEGORY_NOT_FOUND', '분류를 찾을 수 없습니다')
    }
    if (mockItems.some((item) => item.sku === sku)) {
      return errorResponse(409, 'ITEM_SKU_DUPLICATE', '이미 사용 중인 부품 코드입니다.', [
        { field: 'sku', message: '중복된 SKU입니다.' },
      ])
    }
    const now = new Date().toISOString()
    const created: MockItem = {
      id: Math.max(...mockItems.map((item) => item.id)) + 1,
      sku,
      name: body.name.trim(),
      categoryId: body.categoryId,
      barcode: body.barcode,
      description: body.description,
      unit: body.unit,
      defaultSafetyQuantity: body.defaultSafetyQuantity,
      unitPrice: body.unitPrice,
      active: true,
      createdAt: now,
      updatedAt: now,
    }
    mockItems.push(created)
    return ok(toItemDto(created), 201)
  }),

  // IM-04 부품 수정 (SKU · 활성 여부는 바꾸지 않는다)
  http.put(`${API_URL}/items/:itemId`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canWriteItem(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const item = mockItems.find((candidate) => candidate.id === Number(params.itemId))
    if (!item) return errorResponse(404, 'ITEM_NOT_FOUND', '부품을 찾을 수 없습니다')
    const body = (await request.json()) as ItemBody
    const invalid = validateItemBody(body)
    if (invalid) return errorResponse(400, 'INVALID_INPUT_VALUE', invalid)
    if (!findMockCategory(body.categoryId)) {
      return errorResponse(404, 'CATEGORY_NOT_FOUND', '분류를 찾을 수 없습니다')
    }
    if (body.unit !== item.unit && MOCK_ITEM_IDS_IN_USE.has(item.id)) {
      return errorResponse(
        409,
        'ITEM_UNIT_IN_USE',
        '재고나 거래 이력이 있어 단위를 바꿀 수 없습니다',
      )
    }
    Object.assign(item, {
      name: body.name.trim(),
      categoryId: body.categoryId,
      barcode: body.barcode,
      description: body.description,
      unit: body.unit,
      defaultSafetyQuantity: body.defaultSafetyQuantity,
      unitPrice: body.unitPrice,
      updatedAt: new Date().toISOString(),
    })
    return ok(toItemDto(item))
  }),
]
