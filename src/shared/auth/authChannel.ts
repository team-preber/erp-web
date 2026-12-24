// 같은 브라우저의 다른 탭에 로그인 상태가 바뀌었다고 알린다
// 종류만 보내고 토큰, 사용자 정보는 보내지 않는다. 받은 탭은 공유된 refresh 쿠키로 직접 세션을 받는다
export const AUTH_EVENT = {
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
} as const

export type AuthEvent = (typeof AUTH_EVENT)[keyof typeof AUTH_EVENT]

// 보내기와 받기에 같은 채널 객체를 쓴다. 그래야 내 보낸 알림을 내 탭이 받지 않는다
const channel = new BroadcastChannel('auth')

export function notifyOtherTabs(event: AuthEvent) {
  channel.postMessage(event)
}

export function listenOtherTabs(onEvent: (event: AuthEvent) => void) {
  channel.onmessage = ({ data }: MessageEvent<AuthEvent>) => onEvent(data)
}
