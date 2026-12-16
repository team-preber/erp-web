import { delay, type AnyHandler } from 'msw'
import { http } from 'msw/http'
import type { FieldError } from '@/shared/api/apiError'
import { isBranchRole, ROLE, type Role } from '@/shared/auth/permissions'
import { USER_STATUS } from '@/shared/auth/types'
import {
  findMockBranchTenancy,
  findMockLoginHistories,
  findMockUserById,
  isLastActiveAdmin,
  MOCK_HQ_TENANCY,
  mockUsers,
  nextMockUserId,
  parseLoginHistorySize,
  toMockTenancyDto,
  type MockTenancy,
  type MockUser,
} from '@/mocks/data/users'
import { API_URL, errorResponse, getRequestUser, ok } from '@/mocks/mockUtils'

// 목은 API 명세 모양만 따른다. features의 Request 타입을 import하지 않는다
type CreateUserBody = {
  employeeNumber?: string
  name?: string
  role?: string
  warehouseId?: number | null
  position?: string | null
}
// PATCH는 보낸 필드만 바꾼다 → 값이 아니라 키가 "있는지"를 본다
type UpdateUserBody = Omit<CreateUserBody, 'employeeNumber'>

const EMPLOYEE_NUMBER_PATTERN = /^[A-Z0-9]+$/
const EMPLOYEE_NUMBER_MAX_LENGTH = 20
const NAME_MAX_LENGTH = 50
const POSITION_MAX_LENGTH = 30
const MAX_PAGE_SIZE = 50

const SORTABLE_FIELDS = ['createdAt', 'employeeNumber', 'name'] as const
type SortField = (typeof SORTABLE_FIELDS)[number]

function isSortField(value: string): value is SortField {
  return SORTABLE_FIELDS.some((field) => field === value)
}

function isRole(value: unknown): value is Role {
  return Object.values(ROLE).some((role) => role === value)
}

// --- 응답 ---

/** US-03 목록 행 · US-04 등록 응답 */
function toUserSummaryDto(user: MockUser) {
  return {
    id: user.id,
    employeeNumber: user.employeeNumber,
    name: user.name,
    position: user.position,
    role: user.role,
    ...toMockTenancyDto(user),
    status: user.status,
    createdAt: user.createdAt,
  }
}

/** US-05 상세 · US-07 수정 응답 */
function toUserDetailDto(user: MockUser) {
  return {
    ...toUserSummaryDto(user),
    updatedAt: user.updatedAt,
    passwordChangedAt: user.passwordChangedAt,
    lastLoginAt: user.lastLoginAt,
  }
}

// --- 오류 ---

/** US-03~10은 ADMIN만. 통과하면 요청한 관리자를, 아니면 에러 응답을 돌려준다 */
function authorizeAdmin(request: Request): MockUser | Response {
  const user = getRequestUser(request)
  if (!user) return errorResponse(401, 'UNAUTHORIZED', '로그인이 필요합니다')
  // 서버는 비밀번호 변경 전 토큰으로 허용 목록(AU-03 · AU-04 · US-01) 밖의 API를 막는다
  if (user.passwordChangeRequired) {
    return errorResponse(403, 'PASSWORD_CHANGE_REQUIRED', '비밀번호를 변경해야 합니다')
  }
  if (user.role !== ROLE.ADMIN) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
  return user
}

function notFound() {
  return errorResponse(404, 'USER_NOT_FOUND', '사용자를 찾을 수 없습니다')
}

function invalidInput(fieldErrors: FieldError[]) {
  return errorResponse(400, 'INVALID_INPUT_VALUE', '입력값을 확인해 주세요', fieldErrors)
}

function roleTenancyMismatch() {
  return errorResponse(400, 'ROLE_TENANCY_MISMATCH', '역할과 소속이 맞지 않습니다')
}

// --- 검증 ---

function validateName(name: string): FieldError | undefined {
  if (name.length === 0 || name.length > NAME_MAX_LENGTH) {
    return { field: 'name', message: `이름은 1~${NAME_MAX_LENGTH}자로 입력하세요` }
  }
}

function validatePosition(position: string): FieldError | undefined {
  if (position.length > POSITION_MAX_LENGTH) {
    return { field: 'position', message: `직급은 ${POSITION_MAX_LENGTH}자 이내로 입력하세요` }
  }
}

/**
 * 최종 역할과 warehouseId로 저장할 소속을 정한다 (서버 규칙)
 * - 본사 역할: warehouseId를 보내면 안 된다. 소속은 본사
 * - 지점 역할: 활성 지점 창고가 필요하다
 */
function resolveTenancy(
  role: Role,
  warehouseId: number | null | undefined,
): MockTenancy | Response {
  const hasWarehouse = warehouseId !== undefined && warehouseId !== null
  if (!isBranchRole(role)) return hasWarehouse ? roleTenancyMismatch() : MOCK_HQ_TENANCY
  if (!hasWarehouse) return roleTenancyMismatch()
  return (
    findMockBranchTenancy(warehouseId) ??
    errorResponse(400, 'INVALID_TENANCY', '소속 지점을 확인하세요')
  )
}

// 서버 임시 비밀번호: 12자, 영문 + 숫자
function createTemporaryPassword() {
  return `Tmp${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}a`
}

export const userHandlers: AnyHandler[] = [
  // US-03 사용자 목록
  http.get(`${API_URL}/admin/users`, async ({ request }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin

    const params = new URL(request.url).searchParams
    const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
    const role = params.get('role')
    const tenancyType = params.get('tenancyType')
    const warehouseId = params.get('warehouseId')
    const status = params.get('status')
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? 20)
    const [sortField = 'createdAt', sortDirection = 'desc'] = (
      params.get('sort') ?? 'createdAt,desc'
    ).split(',')

    if (!isSortField(sortField) || (sortDirection !== 'asc' && sortDirection !== 'desc')) {
      return errorResponse(400, 'SORT_NOT_ALLOWED', '허용하지 않는 정렬 조건입니다')
    }
    if (!Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) {
      return invalidInput([{ field: 'size', message: `size는 1~${MAX_PAGE_SIZE}입니다` }])
    }

    const filtered = mockUsers
      .filter(
        (user) =>
          (!keyword ||
            user.name.toLowerCase().includes(keyword) ||
            user.employeeNumber.toLowerCase().includes(keyword)) &&
          (!role || user.role === role) &&
          (!tenancyType || toMockTenancyDto(user).tenancyType === tenancyType) &&
          (!warehouseId || String(user.warehouseId) === warehouseId) &&
          (!status || user.status === status),
      )
      .sort((a, b) => {
        // 일시는 표기(+09:00 · Z)가 섞여 있어 문자열이 아니라 시각으로 비교한다
        const result =
          sortField === 'createdAt'
            ? Date.parse(a.createdAt) - Date.parse(b.createdAt)
            : a[sortField].localeCompare(b[sortField], 'ko')
        // 동률이면 id 오름차순
        return (sortDirection === 'asc' ? result : -result) || a.id - b.id
      })
      .map(toUserSummaryDto)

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

  // US-05 사용자 상세
  http.get(`${API_URL}/admin/users/:userId`, async ({ request, params }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin
    const user = findMockUserById(Number(params.userId))
    if (!user) return notFound()
    return ok(toUserDetailDto(user))
  }),

  // US-06 사용자 최근 로그인 기록
  http.get(`${API_URL}/admin/users/:userId/login-histories`, async ({ request, params }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin
    const user = findMockUserById(Number(params.userId))
    if (!user) return notFound()
    const size = parseLoginHistorySize(new URL(request.url).searchParams.get('size'))
    if (size === undefined) return invalidInput([{ field: 'size', message: 'size는 1~20입니다' }])
    return ok(findMockLoginHistories(user.id, size))
  }),

  // US-04 사용자 등록 → 대기 상태 + 임시 비밀번호 1회 응답 (사용자 필드와 같은 층)
  http.post(`${API_URL}/admin/users`, async ({ request }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin

    const body = (await request.json()) as CreateUserBody
    const employeeNumber = body.employeeNumber ?? ''
    const name = body.name?.trim() ?? ''
    const position = body.position?.trim() ?? ''
    const { role } = body

    const fieldErrors: FieldError[] = []
    if (
      !EMPLOYEE_NUMBER_PATTERN.test(employeeNumber) ||
      employeeNumber.length > EMPLOYEE_NUMBER_MAX_LENGTH
    ) {
      fieldErrors.push({
        field: 'employeeNumber',
        message: `사번은 영문 대문자 · 숫자 ${EMPLOYEE_NUMBER_MAX_LENGTH}자 이내입니다`,
      })
    }
    const nameError = validateName(name)
    if (nameError) fieldErrors.push(nameError)
    const positionError = validatePosition(position)
    if (positionError) fieldErrors.push(positionError)
    if (!isRole(role)) fieldErrors.push({ field: 'role', message: '역할을 선택하세요' })
    if (fieldErrors.length > 0 || !isRole(role)) return invalidInput(fieldErrors)

    if (mockUsers.some((user) => user.employeeNumber === employeeNumber)) {
      return errorResponse(409, 'DUPLICATE_EMPLOYEE_NUMBER', '이미 등록된 사번입니다')
    }
    const tenancy = resolveTenancy(role, body.warehouseId)
    if (tenancy instanceof Response) return tenancy

    const now = new Date().toISOString()
    const temporaryPassword = createTemporaryPassword()
    const created: MockUser = {
      id: nextMockUserId(),
      employeeNumber,
      name,
      position: position || null,
      role,
      ...tenancy,
      status: USER_STATUS.PENDING,
      passwordChangeRequired: true,
      password: temporaryPassword,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
      passwordChangedAt: null,
    }
    mockUsers.push(created)
    return ok({ ...toUserSummaryDto(created), temporaryPassword }, 201)
  }),

  // US-07 사용자 수정. 보낸 필드만 검사하고 반영한다 (사번 · 상태는 바꾸지 않는다)
  http.patch(`${API_URL}/admin/users/:userId`, async ({ request, params }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin
    const user = findMockUserById(Number(params.userId))
    if (!user) return notFound()

    const body = (await request.json()) as UpdateUserBody

    // 1. 검사 (통과하기 전에는 user를 바꾸지 않는다)
    const fieldErrors: FieldError[] = []
    const name = body.name?.trim() ?? ''
    if ('name' in body) {
      const nameError = validateName(name)
      if (nameError) fieldErrors.push(nameError)
    }
    const position = body.position?.trim() ?? ''
    if ('position' in body) {
      const positionError = validatePosition(position)
      if (positionError) fieldErrors.push(positionError)
    }
    if ('role' in body && !isRole(body.role)) {
      fieldErrors.push({ field: 'role', message: '역할을 선택하세요' })
    }
    if (fieldErrors.length > 0) return invalidInput(fieldErrors)

    const role = isRole(body.role) ? body.role : user.role
    // 소속은 역할이나 소속을 바꿀 때만 다시 검사한다 (이름만 고칠 때 폐점 지점 때문에 막히지 않게)
    let tenancy: MockTenancy | undefined
    if ('role' in body || 'warehouseId' in body) {
      // 지점 역할인데 소속을 안 보냈으면 지금 소속을 유지한다
      const warehouseId =
        'warehouseId' in body ? body.warehouseId : isBranchRole(role) ? user.warehouseId : undefined
      const resolved = resolveTenancy(role, warehouseId)
      if (resolved instanceof Response) return resolved
      tenancy = resolved
    }
    if (role !== ROLE.ADMIN && isLastActiveAdmin(user)) {
      return errorResponse(409, 'LAST_ADMIN', '마지막 활성 관리자의 역할은 바꿀 수 없습니다')
    }

    // 2. 반영
    if ('name' in body) user.name = name
    // '' = 직급 지우기
    if ('position' in body) user.position = position || null
    user.role = role
    if (tenancy) Object.assign(user, tenancy)
    user.updatedAt = new Date().toISOString()
    return ok(toUserDetailDto(user))
  }),

  // US-08 비활성화 (ACTIVE · PENDING → INACTIVE)
  http.post(`${API_URL}/admin/users/:userId/deactivate`, async ({ request, params }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin
    const user = findMockUserById(Number(params.userId))
    if (!user) return notFound()
    if (user.id === admin.id) {
      return errorResponse(409, 'CANNOT_DEACTIVATE_SELF', '본인 계정은 비활성화할 수 없습니다')
    }
    if (user.status === USER_STATUS.INACTIVE) {
      return errorResponse(409, 'INVALID_STATUS', '이미 비활성화된 계정입니다')
    }
    if (isLastActiveAdmin(user)) {
      return errorResponse(409, 'LAST_ADMIN', '마지막 활성 관리자는 비활성화할 수 없습니다')
    }

    user.status = USER_STATUS.INACTIVE
    user.updatedAt = new Date().toISOString()
    return ok({ id: user.id, status: user.status })
  }),

  // US-09 활성화. 비밀번호 변경이 필요한 계정은 대기로 돌아간다
  http.post(`${API_URL}/admin/users/:userId/activate`, async ({ request, params }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin
    const user = findMockUserById(Number(params.userId))
    if (!user) return notFound()
    if (user.status !== USER_STATUS.INACTIVE) {
      return errorResponse(409, 'INVALID_STATUS', '비활성 계정만 활성화할 수 있습니다')
    }

    user.status = user.passwordChangeRequired ? USER_STATUS.PENDING : USER_STATUS.ACTIVE
    user.updatedAt = new Date().toISOString()
    return ok({ id: user.id, status: user.status })
  }),

  // US-10 비밀번호 초기화. ACTIVE · PENDING은 대기가 되고, INACTIVE는 상태를 유지한다
  http.post(`${API_URL}/admin/users/:userId/reset-password`, async ({ request, params }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin
    const user = findMockUserById(Number(params.userId))
    if (!user) return notFound()
    if (user.id === admin.id) {
      return errorResponse(409, 'CANNOT_RESET_SELF', '본인 비밀번호는 초기화할 수 없습니다')
    }

    const temporaryPassword = createTemporaryPassword()
    user.password = temporaryPassword
    user.passwordChangeRequired = true
    if (user.status !== USER_STATUS.INACTIVE) user.status = USER_STATUS.PENDING
    user.updatedAt = new Date().toISOString()
    return ok({ id: user.id, status: user.status, temporaryPassword })
  }),
]
