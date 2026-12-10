import { delay, type AnyHandler } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { getAffiliation } from '@/shared/auth/permissions'
import { USER_STATUS } from '@/shared/auth/types'
import { findMockUser, toMyProfileDto, toUserDto, type MockUser } from '@/mocks/data/users'
import {
  API_URL,
  clearMockSession,
  createMockToken,
  errorResponse,
  getRequestUser,
  readMockSession,
  saveMockSession,
} from '@/mocks/mockUtils'

// 목은 API 명세 모양만 따른다. features의 Request 타입을 import하지 않는다
type LoginBody = { affiliation: string; employeeNo: string; password: string }
type ChangePasswordBody = { currentPassword: string; newPassword: string }

function sessionResponse(user: MockUser) {
  return HttpResponse.json({ accessToken: createMockToken(user.employeeNo), user: toUserDto(user) })
}

// TODO(지석): 스웨거 확인 후 수정 (실패 사유별 status · code)
export const authHandlers: AnyHandler[] = [
  // A1 로그인
  http.post(`${API_URL}/auth/login`, async ({ request }) => {
    await delay()
    const body = (await request.json()) as LoginBody
    const user = findMockUser(body.employeeNo.trim())

    // 없는 사번과 틀린 비밀번호를 구분하지 않는다
    if (!user || user.password !== body.password) {
      return errorResponse(401, 'INVALID_CREDENTIALS', '사번 또는 비밀번호가 올바르지 않습니다')
    }
    if (getAffiliation(user.role) !== body.affiliation) {
      return errorResponse(401, 'AFFILIATION_MISMATCH', '선택한 소속과 계정의 소속이 다릅니다')
    }
    if (user.status === USER_STATUS.SUSPENDED) {
      return errorResponse(403, 'ACCOUNT_SUSPENDED', '비활성화된 계정입니다. 관리자에게 문의하세요')
    }
    user.lastLoginAt = new Date().toISOString()
    saveMockSession(user.employeeNo)
    return sessionResponse(user)
  }),

  // A2 refresh: 목 세션(= refresh 쿠키)으로 새 토큰 발급
  http.post(`${API_URL}/auth/refresh`, async () => {
    await delay()
    const employeeNo = readMockSession()
    const user = employeeNo ? findMockUser(employeeNo) : undefined

    if (!user || user.status === USER_STATUS.SUSPENDED) {
      clearMockSession()
      return errorResponse(401, 'INVALID_REFRESH_TOKEN', '로그인이 필요합니다')
    }
    return sessionResponse(user)
  }),

  // A3 로그아웃: refresh 쿠키 삭제
  http.post(`${API_URL}/auth/logout`, async () => {
    await delay()
    clearMockSession()
    return new HttpResponse(null, { status: 204 })
  }),

  // A4 비밀번호 변경
  http.patch(`${API_URL}/auth/password`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHORIZED', '로그인이 필요합니다')

    const body = (await request.json()) as ChangePasswordBody
    if (user.password !== body.currentPassword) {
      const message = '현재 비밀번호가 일치하지 않습니다'
      return errorResponse(400, 'INVALID_CURRENT_PASSWORD', message, [
        { field: 'currentPassword', message },
      ])
    }

    user.password = body.newPassword
    user.passwordChangedAt = new Date().toISOString()
    user.passwordChangeRequired = false
    if (user.status === USER_STATUS.PENDING) user.status = USER_STATUS.ACTIVE
    return new HttpResponse(null, { status: 204 })
  }),

  // U1 내 정보
  http.get(`${API_URL}/users/me`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHORIZED', '로그인이 필요합니다')
    return HttpResponse.json(toMyProfileDto(user))
  }),
]
