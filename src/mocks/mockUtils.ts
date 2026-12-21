import { HttpResponse } from 'msw/http'
import type { FieldError } from '@/shared/api/apiError'
import { findMockUser, type MockUser } from '@/mocks/data/users'

export const API_URL = import.meta.env.VITE_API_BASE_URL

/** 서버 공통 에러 형식({ status, code, message, errors? })으로 응답한다 */
export function errorResponse(
  status: number,
  code: string,
  message: string,
  fieldErrors: FieldError[] = [],
) {
  // 서버는 필드 오류가 없으면 errors를 빼고, 있으면 { field, reason }으로 준다
  const errors = fieldErrors.map(({ field, message: reason }) => ({ field, reason }))
  return HttpResponse.json(
    { status, code, message, ...(errors.length > 0 && { errors }) },
    { status },
  )
}

// --- 목 세션: HttpOnly refresh 쿠키 대신 localStorage에 사번을 둔다 ---

const SESSION_KEY = 'mock.session'

export function saveMockSession(employeeNo: string) {
  localStorage.setItem(SESSION_KEY, employeeNo)
}

export function readMockSession(): string | null {
  return localStorage.getItem(SESSION_KEY)
}

export function clearMockSession() {
  localStorage.removeItem(SESSION_KEY)
}

// --- access token: 'mock.{사번}' ---

export function createMockToken(employeeNo: string) {
  return `mock.${employeeNo}`
}

/** Authorization 헤더의 목 토큰으로 요청한 사용자를 찾는다. 없거나 틀리면 undefined */
export function getRequestUser(request: Request): MockUser | undefined {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token?.startsWith('mock.')) return undefined
  return findMockUser(token.slice('mock.'.length))
}

/** 공통 성공 응답 래퍼 { status, data } */
export function ok(data: unknown, status = 200) {
  return HttpResponse.json({ status, data }, { status })
}
