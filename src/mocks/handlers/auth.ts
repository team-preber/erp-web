import { delay, type AnyHandler } from 'msw'
import { http, HttpResponse } from 'msw/http'
import {
  findMockLoginHistories,
  findMockUser,
  parseLoginHistorySize,
  recordMockLogin,
  toMockTenancyDto,
  type MockUser,
} from '@/mocks/data/users'
import {
  API_URL,
  clearMockSession,
  createMockToken,
  errorResponse,
  getRequestUser,
  ok,
  readMockSession,
  saveMockSession,
} from '@/mocks/mockUtils'
import { getAffiliation } from '@/shared/auth/permissions'
import { USER_STATUS } from '@/shared/auth/types'

// 목은 API 명세 모양만 따른다. features의 Request 타입을 import하지 않는다
type LoginBody = { employeeNumber?: string; password?: string; affiliation?: string }
type ChangePasswordBody = { currentPassword?: string; newPassword?: string }

// AU-04 명세: 8~64자, 영문 · 숫자 각 1자 이상
function isValidPassword(password: string) {
  return (
    password.length >= 8 &&
    password.length <= 64 &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password)
  )
}

/** AU-01 · AU-02 · AU-04 응답의 user */
function toAuthUserDto(user: MockUser) {
  return {
    id: user.id,
    employeeNumber: user.employeeNumber,
    name: user.name,
    role: user.role,
    ...toMockTenancyDto(user),
  }
}

/** AU-01 · AU-02 · AU-04 공통 응답 (LoginResponse) */
function sessionResponse(user: MockUser) {
  return ok({
    accessToken: createMockToken(user.employeeNumber),
    tokenType: 'Bearer',
    expiresIn: 1800,
    passwordChangeRequired: user.passwordChangeRequired,
    user: toAuthUserDto(user),
  })
}

/** US-01 내 정보 (MyInfoResponse) */
function toMyInfoDto(user: MockUser) {
  return {
    ...toAuthUserDto(user),
    position: user.position,
    status: user.status,
    createdAt: user.createdAt,
    passwordChangedAt: user.passwordChangedAt,
    lastLoginAt: user.lastLoginAt,
  }
}

export const authHandlers: AnyHandler[] = [
  // AU-01 로그인
  http.post(`${API_URL}/auth/login`, async ({ request }) => {
    await delay()
    const body = (await request.json()) as LoginBody
    const user = findMockUser(body.employeeNumber?.trim() ?? '')

    // 없는 사번과 틀린 비밀번호를 구분하지 않는다
    if (!user || user.password !== body.password) {
      return errorResponse(401, 'INVALID_CREDENTIALS', '사번 또는 비밀번호가 올바르지 않습니다')
    }
    // 서버 순서: 비밀번호 확인 → 소속 확인 → 비활성 확인
    if (getAffiliation(user.role) !== body.affiliation) {
      return errorResponse(401, 'AFFILIATION_MISMATCH', '선택한 소속과 계정의 소속이 다릅니다')
    }
    if (user.status === USER_STATUS.INACTIVE) {
      return errorResponse(403, 'ACCOUNT_INACTIVE', '비활성화된 계정입니다. 관리자에게 문의하세요')
    }
    recordMockLogin(user)
    saveMockSession(user.employeeNumber)
    return sessionResponse(user)
  }),

  // AU-02 refresh: 목 세션(= refresh 쿠키)으로 새 토큰 발급
  http.post(`${API_URL}/auth/refresh`, async () => {
    await delay()
    const employeeNo = readMockSession()
    const user = employeeNo ? findMockUser(employeeNo) : undefined

    if (!user) {
      clearMockSession()
      return errorResponse(401, 'INVALID_REFRESH_TOKEN', '로그인이 필요합니다')
    }
    if (user.status === USER_STATUS.INACTIVE) {
      clearMockSession()
      return errorResponse(403, 'ACCOUNT_INACTIVE', '비활성화된 계정입니다. 관리자에게 문의하세요')
    }
    return sessionResponse(user)
  }),

  // AU-03 로그아웃: 쿠키가 없어도 항상 204
  http.post(`${API_URL}/auth/logout`, async () => {
    await delay()
    clearMockSession()
    return new HttpResponse(null, { status: 204 })
  }),

  // AU-04 비밀번호 변경: 성공하면 새 세션(LoginResponse)을 준다
  http.patch(`${API_URL}/auth/password`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHORIZED', '로그인이 필요합니다')

    const body = (await request.json()) as ChangePasswordBody
    const newPassword = body.newPassword ?? ''
    // 서버는 errors 없이 code만 준다 (화면이 code로 칸을 찾는다)
    if (user.password !== body.currentPassword) {
      return errorResponse(400, 'INVALID_CURRENT_PASSWORD', '현재 비밀번호가 일치하지 않습니다')
    }
    if (!isValidPassword(newPassword)) {
      return errorResponse(400, 'PASSWORD_POLICY_VIOLATION', '비밀번호 규칙을 확인하세요')
    }
    if (newPassword === user.password) {
      return errorResponse(400, 'PASSWORD_SAME_AS_CURRENT', '현재 비밀번호와 같은 비밀번호입니다')
    }

    user.password = newPassword
    user.passwordChangedAt = new Date().toISOString()
    user.passwordChangeRequired = false
    if (user.status === USER_STATUS.PENDING) user.status = USER_STATUS.ACTIVE
    // 목 세션은 사번만 저장하므로 다시 저장하지 않는다 (요청 중 로그아웃한 세션을 되살리지 않게)
    return sessionResponse(user)
  }),

  // US-01 내 정보
  http.get(`${API_URL}/users/me`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHORIZED', '로그인이 필요합니다')
    return ok(toMyInfoDto(user))
  }),

  // US-02 내 최근 로그인 기록. 비밀번호 변경 전(PENDING) 토큰은 허용 목록 밖이라 403
  http.get(`${API_URL}/users/me/login-histories`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHORIZED', '로그인이 필요합니다')
    if (user.passwordChangeRequired) {
      return errorResponse(403, 'PASSWORD_CHANGE_REQUIRED', '비밀번호를 변경해야 합니다')
    }
    const size = parseLoginHistorySize(new URL(request.url).searchParams.get('size'))
    if (size === undefined) {
      return errorResponse(400, 'INVALID_INPUT_VALUE', '입력값을 확인해 주세요', [
        { field: 'size', message: 'size는 1~20입니다' },
      ])
    }
    return ok(findMockLoginHistories(user.id, size))
  }),
]
