import { delay, type AnyHandler } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { findMockMyWarehouse } from '@/mocks/data/warehouses'
import { findMockUser, type MockUser } from '@/mocks/data/users'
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
// TODO(지석): 소속 필드명은 명세 갱신 후 확인 (결정 A)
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
    employeeNumber: user.employeeNo,
    name: user.name,
    role: user.role,
    tenancyType: user.tenancyType,
    // 목 사용자는 아직 지점 코드로 소속을 저장한다. 같은 이름의 지점 창고 id로 바꾼다 (본사는 null)
    warehouseId: findMockMyWarehouse(user)?.id ?? null,
    warehouseName: user.tenancyName,
  }
}

/** AU-01 · AU-02 · AU-04 공통 응답 (LoginResponse) */
function sessionResponse(user: MockUser) {
  return ok({
    accessToken: createMockToken(user.employeeNo),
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
      return errorResponse(
        401,
        'AUTH-INVALID_CREDENTIALS',
        '사번 또는 비밀번호가 올바르지 않습니다',
      )
    }
    // TODO(지석): 목 데이터는 사용자 관리 명세 반영 때 INACTIVE로 바꾼다
    if (user.status === USER_STATUS.SUSPENDED) {
      return errorResponse(
        403,
        'AUTH-ACCOUNT_INACTIVE',
        '비활성화된 계정입니다. 관리자에게 문의하세요',
      )
    }
    // TODO(지석): 소속 불일치 status · code는 명세 갱신 후 맞춘다 (결정 A)
    if (body.affiliation && getAffiliation(user.role) !== body.affiliation) {
      return errorResponse(401, 'AUTH-AFFILIATION_MISMATCH', '선택한 소속과 계정의 소속이 다릅니다')
    }
    user.lastLoginAt = new Date().toISOString()
    saveMockSession(user.employeeNo)
    return sessionResponse(user)
  }),

  // AU-02 refresh: 목 세션(= refresh 쿠키)으로 새 토큰 발급
  http.post(`${API_URL}/auth/refresh`, async () => {
    await delay()
    const employeeNo = readMockSession()
    const user = employeeNo ? findMockUser(employeeNo) : undefined

    if (!user) {
      clearMockSession()
      return errorResponse(401, 'AUTH-INVALID_REFRESH_TOKEN', '로그인이 필요합니다')
    }
    if (user.status === USER_STATUS.SUSPENDED) {
      clearMockSession()
      return errorResponse(
        403,
        'AUTH-ACCOUNT_INACTIVE',
        '비활성화된 계정입니다. 관리자에게 문의하세요',
      )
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
    // 명세는 fieldErrors를 약속하지 않으므로 code만 준다 (화면이 code로 칸을 찾는다)
    if (user.password !== body.currentPassword) {
      return errorResponse(
        400,
        'AUTH-INVALID_CURRENT_PASSWORD',
        '현재 비밀번호가 일치하지 않습니다',
      )
    }
    if (!isValidPassword(newPassword)) {
      return errorResponse(400, 'AUTH-PASSWORD_POLICY_VIOLATION', '비밀번호 규칙을 확인하세요')
    }
    if (newPassword === user.password) {
      return errorResponse(
        400,
        'AUTH-PASSWORD_SAME_AS_CURRENT',
        '현재 비밀번호와 같은 비밀번호입니다',
      )
    }

    user.password = newPassword
    user.passwordChangedAt = new Date().toISOString()
    user.passwordChangeRequired = false
    if (user.status === USER_STATUS.PENDING) user.status = USER_STATUS.ACTIVE
    // 서버는 refresh 계열을 새로 만든다. 목에서는 세션을 다시 저장하는 것으로 흉내 낸다
    saveMockSession(user.employeeNo)
    return sessionResponse(user)
  }),

  // US-01 내 정보
  http.get(`${API_URL}/users/me`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHORIZED', '로그인이 필요합니다')
    return ok(toMyInfoDto(user))
  }),
]
