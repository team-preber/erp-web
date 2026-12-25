import { delay, type AnyHandler } from 'msw'
import { http } from 'msw/http'
import { findMockCategory } from '@/mocks/data/items'
import { mockPurchaseOrders, type MockPurchaseOrder } from '@/mocks/data/purchaseOrders'
import { findMockUserById, type MockUser } from '@/mocks/data/users'
import {
  findMockVendor,
  mockVendors,
  nextMockVendorCode,
  toVendorDto,
  toVendorOptionDto,
  type MockPaymentTerms,
  type MockVendor,
} from '@/mocks/data/vendors'
import { findMockWarehouse } from '@/mocks/data/warehouses'
import { API_URL, errorResponse, getRequestUser, ok } from '@/mocks/mockUtils'
import type { FieldError } from '@/shared/api/apiError'
import { isBranchRole } from '@/shared/auth/permissions'

const SORT_FIELDS = ['code', 'name', 'lastConfirmedAt'] as const
type SortField = (typeof SORT_FIELDS)[number]

const PAYMENT_TERMS: readonly MockPaymentTerms[] = ['NET_30', 'NET_45', 'PREPAID']
const PHONE_PATTERN = /^[0-9-]*[0-9][0-9-]*$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isSortField(value: string): value is SortField {
  return SORT_FIELDS.some((field) => field === value)
}

function isPaymentTerms(value: unknown): value is MockPaymentTerms {
  return PAYMENT_TERMS.some((terms) => terms === value)
}

// 공급사 관리는 ADMIN, HQ_MANAGER만
function canManageVendor(user: MockUser): boolean {
  return user.role === 'ADMIN' || user.role === 'HQ_MANAGER'
}

// 확정 이력이 있는 PO의 가장 늦은 확정 시각
function lastConfirmedAtOf(vendorId: number): string | null {
  const confirmedAts = mockPurchaseOrders
    .filter((order) => order.vendorId === vendorId && order.confirmedAt !== null)
    .map((order) => order.confirmedAt ?? '')
  return confirmedAts.length > 0 ? confirmedAts.reduce((a, b) => (a > b ? a : b)) : null
}

function toDto(vendor: MockVendor) {
  return toVendorDto(vendor, lastConfirmedAtOf(vendor.id))
}

function orderAmount(order: MockPurchaseOrder): number {
  return order.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0)
}

// VendorDetailResponse: 상세 값 + 전체 기간 거래 요약
function toDetailDto(vendor: MockVendor) {
  const orders = mockPurchaseOrders.filter((order) => order.vendorId === vendor.id)
  const countOf = (status: MockPurchaseOrder['status']) =>
    orders.filter((order) => order.status === status).length
  const { lastConfirmedAt, ...summary } = toDto(vendor)
  return {
    ...summary,
    orderEmail: vendor.orderEmail,
    address: vendor.address,
    memo: vendor.memo,
    summary: {
      totalOrderCount: orders.length,
      totalTransactionAmount: orders
        .filter((order) => ['CONFIRMED', 'RECEIVING', 'RECEIVED'].includes(order.status))
        .reduce((sum, order) => sum + orderAmount(order), 0),
      inProgressOrderCount: countOf('DRAFT') + countOf('CONFIRMED') + countOf('RECEIVING'),
      lastConfirmedAt,
      statusCounts: {
        draft: countOf('DRAFT'),
        confirmed: countOf('CONFIRMED'),
        receiving: countOf('RECEIVING'),
        received: countOf('RECEIVED'),
        canceled: countOf('CANCELED'),
      },
    },
  }
}

// VendorPurchaseOrderResponse. 작성자는 생성 이력의 이름, 입고일은 RECEIVED만
function toVendorPurchaseOrderDto(order: MockPurchaseOrder) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    confirmedAt: order.confirmedAt,
    expectedArrivalDate: order.expectedArrivalDate,
    receiptDate: order.status === 'RECEIVED' ? order.receiptDate : null,
    warehouseName: findMockWarehouse(order.warehouseId)?.name ?? null,
    lineCount: order.lines.length,
    totalAmount: orderAmount(order),
    createdByName: findMockUserById(order.createdByUserId)?.name ?? null,
  }
}

// 확정 시각 최신순, 미확정은 뒤로, 동률 id 내림차순
function compareByConfirmedAt(a: MockPurchaseOrder, b: MockPurchaseOrder): number {
  if (a.confirmedAt === null || b.confirmedAt === null) {
    return Number(a.confirmedAt === null) - Number(b.confirmedAt === null) || b.id - a.id
  }
  return b.confirmedAt.localeCompare(a.confirmedAt) || b.id - a.id
}

const PURCHASE_ORDER_STATUSES = ['DRAFT', 'CONFIRMED', 'RECEIVING', 'RECEIVED', 'CANCELED'] as const

// 최근 확정 시각이 없는 공급사는 방향과 상관없이 항상 뒤로, 동률이면 id 오름차순
function compareVendors(field: SortField, direction: 'asc' | 'desc') {
  return (a: ReturnType<typeof toDto>, b: ReturnType<typeof toDto>) => {
    const sign = direction === 'asc' ? 1 : -1
    if (field === 'lastConfirmedAt') {
      if (a.lastConfirmedAt === null || b.lastConfirmedAt === null) {
        return (
          Number(a.lastConfirmedAt === null) - Number(b.lastConfirmedAt === null) || a.id - b.id
        )
      }
      return sign * a.lastConfirmedAt.localeCompare(b.lastConfirmedAt) || a.id - b.id
    }
    return sign * a[field].localeCompare(b[field], 'ko') || a.id - b.id
  }
}

type VendorWriteBody = {
  name?: unknown
  categoryIds?: unknown
  contactName?: unknown
  phone?: unknown
  orderEmail?: unknown
  paymentTerms?: unknown
  memo?: unknown
  address?: unknown
}

type VendorWriteValues = Omit<MockVendor, 'id' | 'code' | 'active'>

// 빈 문자열은 null로
function toOptionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

// 등록, 수정 공통 검사. 통과하면 저장할 값, 아니면 오류 응답
function validateWriteBody(
  body: VendorWriteBody,
): { values: VendorWriteValues } | { error: Response } {
  const fieldErrors: FieldError[] = []
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const contactName = typeof body.contactName === 'string' ? body.contactName.trim() : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
  const orderEmail = toOptionalText(body.orderEmail)
  const memo = toOptionalText(body.memo)
  const address = toOptionalText(body.address)
  const categoryIds = Array.isArray(body.categoryIds)
    ? [...new Set(body.categoryIds.filter((id): id is number => typeof id === 'number'))]
    : []

  if (name.length < 1 || name.length > 50)
    fieldErrors.push({ field: 'name', message: '공급사명은 1~50자로 입력하세요' })
  if (categoryIds.length === 0 || categoryIds.some((id) => id <= 0))
    fieldErrors.push({ field: 'categoryIds', message: '담당 부품 영역을 1개 이상 선택하세요' })
  if (contactName.length < 1 || contactName.length > 20)
    fieldErrors.push({ field: 'contactName', message: '담당자는 1~20자로 입력하세요' })
  if (!PHONE_PATTERN.test(phone) || phone.length > 30)
    fieldErrors.push({ field: 'phone', message: '연락처는 숫자와 하이픈만 30자 이내로 입력하세요' })
  if (orderEmail !== null && (!EMAIL_PATTERN.test(orderEmail) || orderEmail.length > 255))
    fieldErrors.push({ field: 'orderEmail', message: '이메일 형식이 올바르지 않습니다' })
  if (
    body.paymentTerms !== null &&
    body.paymentTerms !== undefined &&
    !isPaymentTerms(body.paymentTerms)
  )
    fieldErrors.push({ field: 'paymentTerms', message: '결제 조건이 올바르지 않습니다' })
  if (memo !== null && memo.length > 300)
    fieldErrors.push({ field: 'memo', message: '메모는 300자 이내로 입력하세요' })
  if (address !== null && address.length > 255)
    fieldErrors.push({ field: 'address', message: '주소는 255자 이내로 입력하세요' })
  if (fieldErrors.length > 0) {
    return {
      error: errorResponse(400, 'INVALID_INPUT_VALUE', '입력값을 확인하세요', fieldErrors),
    }
  }

  // 없는 분류 404, 하위 분류 400
  const missing = categoryIds.find((id) => !findMockCategory(id))
  if (missing !== undefined) {
    return {
      error: errorResponse(404, 'CATEGORY_NOT_FOUND', '존재하지 않는 부품 분류가 있습니다'),
    }
  }
  if (categoryIds.some((id) => findMockCategory(id)?.parentCategoryId !== null)) {
    return {
      error: errorResponse(400, 'INVALID_INPUT_VALUE', '입력값을 확인하세요', [
        { field: 'categoryIds', message: '대분류만 선택할 수 있습니다' },
      ]),
    }
  }

  return {
    values: {
      name,
      categoryIds,
      contactName,
      phone,
      orderEmail,
      paymentTerms: isPaymentTerms(body.paymentTerms) ? body.paymentTerms : null,
      memo,
      address,
    },
  }
}

export const vendorHandlers: AnyHandler[] = [
  // 공급사 선택 목록 (드롭다운 전용, 페이지 없음, 이름순)
  http.get(`${API_URL}/vendors/options`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (isBranchRole(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const params = new URL(request.url).searchParams
    const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
    const active = params.get('active')

    const vendors = mockVendors
      .filter(
        (vendor) =>
          !keyword ||
          vendor.name.toLowerCase().includes(keyword) ||
          vendor.code.toLowerCase().includes(keyword),
      )
      .filter((vendor) => active === null || String(vendor.active) === active)
      .sort((a, b) => a.name.localeCompare(b.name, 'ko') || a.id - b.id)
    return ok(vendors.map(toVendorOptionDto))
  }),

  // 공급사 관리 목록
  http.get(`${API_URL}/vendors`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canManageVendor(user)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const params = new URL(request.url).searchParams
    const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
    const categoryId = params.get('categoryId')
    const active = params.get('active')
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? 10)
    const sortParam = params.get('sort') || 'code,asc'
    const [sortField = '', sortDirection = 'asc'] = sortParam.split(',')

    if (!isSortField(sortField) || (sortDirection !== 'asc' && sortDirection !== 'desc')) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '정렬 조건이 올바르지 않습니다')
    }
    if (!Number.isInteger(size) || size < 1 || size > 50) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '페이지 크기가 올바르지 않습니다')
    }
    if (categoryId !== null) {
      const category = findMockCategory(Number(categoryId))
      if (!category) return errorResponse(404, 'CATEGORY_NOT_FOUND', '부품 분류를 찾을 수 없습니다')
      if (category.parentCategoryId !== null) {
        return errorResponse(400, 'INVALID_INPUT_VALUE', '대분류만 선택할 수 있습니다')
      }
    }

    const filtered = mockVendors
      .filter(
        (vendor) =>
          (!keyword ||
            vendor.name.toLowerCase().includes(keyword) ||
            vendor.code.toLowerCase().includes(keyword) ||
            (vendor.contactName ?? '').toLowerCase().includes(keyword)) &&
          (categoryId === null || vendor.categoryIds.includes(Number(categoryId))) &&
          (active === null || String(vendor.active) === active),
      )
      .map(toDto)
      .sort(compareVendors(sortField, sortDirection))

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

  // 공급사 등록. 공급사코드는 서버가 만든다
  http.post(`${API_URL}/vendors`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canManageVendor(user)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const result = validateWriteBody((await request.json()) as VendorWriteBody)
    if ('error' in result) return result.error

    const vendor: MockVendor = {
      id: Math.max(0, ...mockVendors.map((item) => item.id)) + 1,
      code: nextMockVendorCode(),
      ...result.values,
      active: true,
    }
    mockVendors.push(vendor)
    return ok(toDto(vendor), 201)
  }),

  // 공급사 상세 + 거래 요약 (비활성도 조회 가능). /vendors/options 뒤에 둔다
  http.get(`${API_URL}/vendors/:vendorId`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canManageVendor(user)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const vendor = findMockVendor(Number(params.vendorId))
    if (!vendor) return errorResponse(404, 'VENDOR_NOT_FOUND', '공급사를 찾을 수 없습니다')
    return ok(toDetailDto(vendor))
  }),

  // 공급사 수정 (전체 교체). 비활성 공급사도 수정 가능, code와 active는 보내도 무시
  http.put(`${API_URL}/vendors/:vendorId`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canManageVendor(user)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const vendor = findMockVendor(Number(params.vendorId))
    if (!vendor) return errorResponse(404, 'VENDOR_NOT_FOUND', '공급사를 찾을 수 없습니다')
    const result = validateWriteBody((await request.json()) as VendorWriteBody)
    if ('error' in result) return result.error
    Object.assign(vendor, result.values)
    return ok(toDto(vendor))
  }),

  // 공급사 거래 이력 (전체 기간, 상태 필터 후 페이지)
  http.get(`${API_URL}/vendors/:vendorId/purchase-orders`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canManageVendor(user)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const vendor = findMockVendor(Number(params.vendorId))
    if (!vendor) return errorResponse(404, 'VENDOR_NOT_FOUND', '공급사를 찾을 수 없습니다')
    const searchParams = new URL(request.url).searchParams
    const status = searchParams.get('status')
    const page = Number(searchParams.get('page') ?? 0)
    const size = Number(searchParams.get('size') ?? 10)
    if (status !== null && !PURCHASE_ORDER_STATUSES.some((value) => value === status)) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '상태 조건이 올바르지 않습니다')
    }
    if (!Number.isInteger(size) || size < 1 || size > 50) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '페이지 크기가 올바르지 않습니다')
    }

    const filtered = mockPurchaseOrders
      .filter(
        (order) => order.vendorId === vendor.id && (status === null || order.status === status),
      )
      .sort(compareByConfirmedAt)
    const totalPages = Math.ceil(filtered.length / size)
    return ok({
      content: filtered.slice(page * size, page * size + size).map(toVendorPurchaseOrderDto),
      page,
      size,
      totalElements: filtered.length,
      totalPages,
      hasNext: page + 1 < totalPages,
    })
  }),

  // 활성 상태 변경. 같은 상태를 다시 보내도 200
  http.patch(`${API_URL}/vendors/:vendorId/status`, async ({ request, params }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (!canManageVendor(user)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const vendor = findMockVendor(Number(params.vendorId))
    if (!vendor) return errorResponse(404, 'VENDOR_NOT_FOUND', '공급사를 찾을 수 없습니다')
    const body = (await request.json()) as { active?: unknown }
    if (typeof body.active !== 'boolean') {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '입력값을 확인하세요', [
        { field: 'active', message: '활성 여부를 보내야 합니다' },
      ])
    }
    vendor.active = body.active
    return ok(toDto(vendor))
  }),
]
