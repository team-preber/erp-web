import { delay, type AnyHandler } from 'msw'
import type { FieldError } from '@/shared/api/apiError'
import { isBranchRole, ROLE, type Role } from '@/shared/auth/permissions'
import { TENANCY_TYPE, USER_STATUS } from '@/shared/auth/types'
import {
  findMockTenancy,
  findMockUserById,
  mockBranches,
  mockUsers,
  nextMockUserId,
  toAdminUserDto,
  type MockUser,
} from '@/mocks/data/users'
import { API_URL, errorResponse, getRequestUser, ok } from '@/mocks/mockUtils'
import { http } from 'msw/http'

// 목은 API 명세 모양만 따른다. features의 Request 타입을 import하지 않는다
type UserBody = {
  name: string
  role: string
  tenancyType: string
  tenancyId: string
  position: string | null
}
type CreateUserBody = UserBody & { employeeNo: string }
type SavedUserFields = Pick<
  MockUser,
  'name' | 'role' | 'position' | 'tenancyType' | 'tenancyId' | 'tenancyName'
>

const SORTABLE_FIELDS = ['employeeNo', 'name', 'createdAt'] as const
type SortField = (typeof SORTABLE_FIELDS)[number]

function isSortField(value: string): value is SortField {
  return SORTABLE_FIELDS.some((field) => field === value)
}

function isRole(value: string): value is Role {
  return Object.values(ROLE).some((role) => role === value)
}

/** M1~M6은 ADMIN만. 통과하면 요청한 관리자를, 아니면 에러 응답을 돌려준다 */
function authorizeAdmin(request: Request): MockUser | Response {
  const user = getRequestUser(request)
  if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
  if (user.role !== ROLE.ADMIN) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
  return user
}

function notFound() {
  return errorResponse(404, 'USER_NOT_FOUND', '사용자를 찾을 수 없습니다')
}

/** 등록 · 수정 공통 검증. 통과하면 저장할 값을, 실패하면 칸별 오류를 돌려준다 */
function parseUserBody(body: UserBody): SavedUserFields | FieldError[] {
  const name = body.name?.trim() ?? ''
  if (!name) return [{ field: 'name', message: '이름을 입력하세요' }]
  if (!isRole(body.role)) return [{ field: 'role', message: '권한을 선택하세요' }]
  const tenancy = findMockTenancy(body.tenancyType, body.tenancyId)
  if (!tenancy) return [{ field: 'tenancyId', message: '소속을 선택하세요' }]
  // 지점 권한은 지점 소속, 본사 · 관리자 권한은 본사 소속만 가능
  if (isBranchRole(body.role) !== (tenancy.tenancyType === TENANCY_TYPE.BRANCH)) {
    return [{ field: 'role', message: '소속과 맞지 않는 권한입니다' }]
  }
  return { name, role: body.role, position: body.position?.trim() || null, ...tenancy }
}

function invalidInput(fieldErrors: FieldError[]) {
  return errorResponse(400, 'INVALID_INPUT_VALUE', '입력값을 확인해 주세요', fieldErrors)
}

// 임시 비밀번호: 영문 + 숫자 8자 (비밀번호 규칙을 만족)
function createTemporaryPassword() {
  return `Tmp${Math.floor(1000 + Math.random() * 9000)}a`
}

// TODO(지석): 스웨거 확인 후 수정 (경로 · 검색 파라미터 · 에러 code · 임시 비밀번호 응답)
export const userHandlers: AnyHandler[] = [
  // U2 지점 목록 (로그인한 모든 사용자)
  http.get(`${API_URL}/branches`, async ({ request }) => {
    await delay()
    if (!getRequestUser(request)) {
      return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    }
    return ok(mockBranches)
  }),

  // M1 사용자 목록
  http.get(`${API_URL}/admin/users`, async ({ request }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin

    const params = new URL(request.url).searchParams
    const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
    const role = params.get('role')
    const tenancyId = params.get('tenancyId')
    const status = params.get('status')
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? 20)
    const [sortField = 'createdAt', sortDirection = 'desc'] = (
      params.get('sort') ?? 'createdAt,desc'
    ).split(',')

    if (!isSortField(sortField) || (sortDirection !== 'asc' && sortDirection !== 'desc')) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '정렬 조건이 올바르지 않습니다')
    }

    const filtered = mockUsers
      .filter(
        (user) =>
          (!keyword ||
            user.name.toLowerCase().includes(keyword) ||
            user.employeeNo.toLowerCase().includes(keyword)) &&
          (!role || user.role === role) &&
          (!tenancyId || user.tenancyId === tenancyId) &&
          (!status || user.status === status),
      )
      .sort((a, b) => {
        const result = a[sortField].localeCompare(b[sortField], 'ko')
        // 동률이면 id 오름차순
        return (sortDirection === 'asc' ? result : -result) || a.id - b.id
      })
      .map(toAdminUserDto)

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

  // M3 사용자 상세
  http.get(`${API_URL}/admin/users/:userId`, async ({ request, params }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin
    const user = findMockUserById(Number(params.userId))
    if (!user) return notFound()
    return ok(toAdminUserDto(user))
  }),

  // M2 사용자 등록 → 대기 상태 + 임시 비밀번호 1회 응답
  http.post(`${API_URL}/admin/users`, async ({ request }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin

    const body = (await request.json()) as CreateUserBody
    const employeeNo = body.employeeNo?.trim().toUpperCase() ?? ''
    if (!employeeNo) return invalidInput([{ field: 'employeeNo', message: '사번을 입력하세요' }])
    if (mockUsers.some((user) => user.employeeNo === employeeNo)) {
      const message = '이미 등록된 사번입니다'
      return errorResponse(409, 'USER_EMPLOYEE_NO_DUPLICATE', message, [
        { field: 'employeeNo', message },
      ])
    }
    const fields = parseUserBody(body)
    if (Array.isArray(fields)) return invalidInput(fields)

    const now = new Date().toISOString()
    const temporaryPassword = createTemporaryPassword()
    const created: MockUser = {
      id: nextMockUserId(),
      employeeNo,
      ...fields,
      status: USER_STATUS.PENDING,
      passwordChangeRequired: true,
      password: temporaryPassword,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
      passwordChangedAt: null,
    }
    mockUsers.push(created)
    return ok({ user: toAdminUserDto(created), temporaryPassword }, 201)
  }),

  // M4 사용자 수정 (사번 · 상태는 바꾸지 않는다)
  http.patch(`${API_URL}/admin/users/:userId`, async ({ request, params }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin
    const user = findMockUserById(Number(params.userId))
    if (!user) return notFound()

    const fields = parseUserBody((await request.json()) as UserBody)
    if (Array.isArray(fields)) return invalidInput(fields)

    Object.assign(user, fields, { updatedAt: new Date().toISOString() })
    return ok(toAdminUserDto(user))
  }),

  // M5 비활성화 (본인은 불가)
  http.post(`${API_URL}/admin/users/:userId/suspend`, async ({ request, params }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin
    const user = findMockUserById(Number(params.userId))
    if (!user) return notFound()
    if (user.id === admin.id) {
      return errorResponse(409, 'CANNOT_SUSPEND_SELF', '본인 계정은 비활성화할 수 없습니다')
    }

    user.status = USER_STATUS.SUSPENDED
    user.updatedAt = new Date().toISOString()
    return ok(toAdminUserDto(user))
  }),

  // M5 활성화. 첫 비밀번호 변경 전이면 대기로 돌아간다
  http.post(`${API_URL}/admin/users/:userId/active`, async ({ request, params }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin
    const user = findMockUserById(Number(params.userId))
    if (!user) return notFound()

    user.status = user.passwordChangeRequired ? USER_STATUS.PENDING : USER_STATUS.ACTIVE
    user.updatedAt = new Date().toISOString()
    return ok(toAdminUserDto(user))
  }),

  // M6 비밀번호 초기화 → 임시 비밀번호 1회 응답, 다음 로그인 때 변경 강제
  // TODO(지석): 초기화 후 상태(ACTIVE 유지 vs PENDING) 백엔드 확인
  http.post(`${API_URL}/admin/users/:userId/reset-password`, async ({ request, params }) => {
    await delay()
    const admin = authorizeAdmin(request)
    if (admin instanceof Response) return admin
    const user = findMockUserById(Number(params.userId))
    if (!user) return notFound()

    const temporaryPassword = createTemporaryPassword()
    user.password = temporaryPassword
    user.passwordChangeRequired = true
    user.updatedAt = new Date().toISOString()
    return ok({ temporaryPassword })
  }),
]
