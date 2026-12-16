import * as axios from 'axios'

export type FieldError = {
  field: string
  message: string
}

// 서버 공통 오류 응답 (erp-common ErpResponse.failure): { status, code, message, errors? }
type ApiErrorBody = {
  code: string
  message: string
  errors?: { field: string; reason: string }[]
}

export const NETWORK_ERROR_CODE = 'NETWORK_ERROR'
export const UNKNOWN_ERROR_CODE = 'UNKNOWN_ERROR'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fieldErrors: FieldError[]
  readonly data: unknown

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors: FieldError[] = [],
    data: unknown = null,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
    this.data = data
  }
}

/** 에러가 ApiError인지 판단*/

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

function isApiErrorBody(data: unknown): data is ApiErrorBody {
  return (
    typeof data === 'object' &&
    data !== null &&
    'code' in data &&
    typeof data.code === 'string' &&
    'message' in data &&
    typeof data.message === 'string'
  )
}

/** 어떤 에러든 ApiError로 변환한다 (응답이 없으면 status 0) */
export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) return error
  if (!axios.isAxiosError(error)) {
    return new ApiError(0, UNKNOWN_ERROR_CODE, '알 수 없는 오류가 발생했습니다.')
  }
  // 요청은 나갔는데 응답이 없음: 서버 다운, 네트워크 끊김, 타임아웃
  if (!error.response) {
    return new ApiError(0, NETWORK_ERROR_CODE, '서버에 연결할 수 없습니다.')
  }

  const { status, data } = error.response
  // GATEWAY 프록시가 HTML 에러 페이지를 주는 경우처럼 형식이 다르면 원본만 보관
  if (!isApiErrorBody(data)) {
    return new ApiError(status, UNKNOWN_ERROR_CODE, '요청을 처리하지 못했습니다', [], data)
  }
  // 서버의 reason을 화면에서 쓰는 message로 바꿔 담는다
  const fieldErrors = (data.errors ?? []).map(({ field, reason }) => ({ field, message: reason }))
  return new ApiError(status, data.code, data.message, fieldErrors, data)
}
