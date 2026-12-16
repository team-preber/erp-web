import { isAxiosError, type AxiosInstance, type AxiosResponse } from 'axios'

/* eslint-disable no-console -- 개발 모드 API 로거. 배포 빌드(import.meta.env.DEV = false)에서는 붙지 않는다 */

// 로그에 남기면 안 되는 값 (컨벤션: 인증 정보는 로그에 출력하지 않는다)
const SECRET_KEYS = new Set([
  'accessToken',
  'password',
  'currentPassword',
  'newPassword',
  'temporaryPassword',
])

const attached = new WeakSet<AxiosInstance>()

function mask(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(mask)
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, SECRET_KEYS.has(key) ? '***' : mask(item)]),
  )
}

// axios는 보낸 본문을 JSON 문자열로 들고 있으므로 객체로 되돌려 찍는다
function parseBody(data: unknown): unknown {
  if (typeof data !== 'string') return data
  try {
    return JSON.parse(data)
  } catch {
    return data
  }
}

function log({ config, status, data }: AxiosResponse) {
  // client 요청은 url이 baseURL 뒤 경로뿐이라 합쳐서 refresh(전체 경로)와 같은 모양으로 찍는다
  const url = `${config.baseURL ?? ''}${config.url ?? ''}`
  console.groupCollapsed(`[API] ${status} ${config.method?.toUpperCase()} ${url}`)
  if (config.params) console.log('params', config.params)
  if (config.data) console.log('request', mask(parseBody(config.data)))
  console.log('response', mask(data))
  console.groupEnd()
}

/**
 * 개발 모드에서 모든 요청의 응답(오류 응답 포함)을 콘솔에 찍는다. 목 · 실제 백엔드 모두 해당
 * 다른 인터셉터보다 먼저 붙여야 401 원본과 재시도 요청이 각각 보인다
 */
export function attachDevLogger(instance: AxiosInstance) {
  // HMR로 client.ts가 다시 실행돼도 기본 axios에 두 번 붙지 않게 한다
  if (!import.meta.env.DEV || attached.has(instance)) return
  attached.add(instance)
  instance.interceptors.response.use(
    (response) => {
      log(response)
      return response
    },
    (error: unknown) => {
      if (isAxiosError(error) && error.response) log(error.response)
      return Promise.reject(error)
    },
  )
}
