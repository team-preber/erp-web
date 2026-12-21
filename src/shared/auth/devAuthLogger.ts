import { toApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'

/* eslint-disable no-console -- 개발 모드 인증 로거. 배포 빌드(import.meta.env.DEV = false)에서는 아무것도 하지 않는다 */

// 토큰 값은 찍지 않고 순번만 찍는다 (컨벤션: 인증 정보는 로그에 출력하지 않는다)
// - refresh 토큰: HttpOnly 쿠키라 값을 읽을 수 없어 순번을 따로 센다. 로그인 = #1, refresh 성공마다 +1
//   refresh는 Web Locks로 탭 사이에 하나씩만 돌아서, localStorage에 두면 모든 탭이 같은 순번을 본다
// - access 토큰: 탭마다 메모리에 따로 있으므로 탭 안에서만 센다
const REFRESH_SEQ_KEY = 'dev.auth.refreshSeq'
const TAB_ID_KEY = 'dev.auth.tabId'

let accessSeq = 0

// 탭 구분용 짧은 이름 (새로고침해도 유지, 탭마다 다름)
function tabLabel(): string {
  let id = sessionStorage.getItem(TAB_ID_KEY)
  if (!id) {
    id = crypto.randomUUID().slice(0, 4)
    sessionStorage.setItem(TAB_ID_KEY, id)
  }
  return `[AUTH 탭 ${id}]`
}

// 이 기능을 넣기 전에 로그인한 세션은 순번을 모른다 → '#?'
function readRefreshSeq(): number | null {
  const seq = Number(localStorage.getItem(REFRESH_SEQ_KEY))
  return Number.isInteger(seq) && seq > 0 ? seq : null
}

function seqLabel(seq: number | null): string {
  return seq === null ? '#?' : `#${seq}`
}

function elapsed(from: number): string {
  return `${Math.round(performance.now() - from)}ms`
}

export type RefreshTrace = {
  waitStartedAt: number
  sentAt: number
  sentSeq: number | null
}

/** refresh를 시작할 때 (락을 기다리기 전). 배포 빌드에서는 null */
export function traceRefreshWait(): RefreshTrace | null {
  if (!import.meta.env.DEV) return null
  console.log(`${tabLabel()} refresh 대기 · 다른 탭이 refresh 중이면 여기서 기다린다`)
  return { waitStartedAt: performance.now(), sentAt: 0, sentSeq: null }
}

/** 락을 얻고 요청을 보내기 직전 */
export function traceRefreshSend(trace: RefreshTrace | null) {
  if (!import.meta.env.DEV || !trace) return
  trace.sentAt = performance.now()
  trace.sentSeq = readRefreshSeq()
  console.log(
    `${tabLabel()} refresh 요청 · refresh 토큰 ${seqLabel(trace.sentSeq)} 전송 (락 대기 ${elapsed(trace.waitStartedAt)})`,
  )
}

/** 응답 성공. 락 안에서 불러야 다른 탭과 순번이 겹치지 않는다 */
export function traceRefreshSuccess(trace: RefreshTrace | null) {
  if (!import.meta.env.DEV || !trace) return
  const nextSeq = trace.sentSeq === null ? null : trace.sentSeq + 1
  if (nextSeq !== null) localStorage.setItem(REFRESH_SEQ_KEY, String(nextSeq))
  accessSeq += 1
  console.log(
    `${tabLabel()} refresh 성공 · refresh 토큰 ${seqLabel(trace.sentSeq)} → ${seqLabel(nextSeq)} · access #${accessSeq} (요청 ${elapsed(trace.sentAt)})`,
  )
}

/** 요청 실패 (refresh 401 · 네트워크 오류 · 세션 변경) */
export function traceRefreshFailure(trace: RefreshTrace | null, error: unknown) {
  if (!import.meta.env.DEV || !trace) return
  const { status, code } = toApiError(error)
  console.warn(
    `${tabLabel()} refresh 실패 · ${status} ${code} · 보낸 refresh 토큰 ${seqLabel(trace.sentSeq)}`,
  )
}

// 로그인 · 비밀번호 변경(새 계열)과 세션 종료는 스토어의 세션 번호가 바뀌는 것으로 잡는다
if (import.meta.env.DEV) {
  const unsubscribe = useAuthStore.subscribe((state, prev) => {
    if (state.sessionVersion === prev.sessionVersion) return
    if (state.status === 'authenticated') {
      localStorage.setItem(REFRESH_SEQ_KEY, '1')
      accessSeq += 1
      console.log(
        `${tabLabel()} 새 세션 (로그인 · 비밀번호 변경) · refresh 토큰 #1 (새 계열) · access #${accessSeq}`,
      )
      return
    }
    console.log(`${tabLabel()} 세션 종료 (로그아웃 · refresh 실패)`)
  })
  // HMR로 이 파일이 다시 실행되면 이전 구독을 끊어 로그가 두 번 찍히지 않게 한다
  import.meta.hot?.dispose(unsubscribe)
}
