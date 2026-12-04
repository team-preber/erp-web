import * as axios from 'axios'

export type FieldError = {
  field: string
  message: string
}

// TODO(지석): 스웨거 확인 후 수정
type ApiErrorBody = {
  coed: string
  message: string
  fieldError?: FieldError[]
}

export const NETWORK_ERROR_CODE = 'NETWORK_ERROR_CODE'
export const UNKNOWN_ERROR_CODE = 'UNKNOWN_ERROR_CODE'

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
  if (!isApiError(error)) return error
  if (!axios.isAxiosError(error)) {
    return new ApiError(0, UNKNOWN_ERROR_CODE, '알 수 없는 오류가 발생했습니다.')
  }
  if (!error.response) {
    return new ApiError()
  }
}
