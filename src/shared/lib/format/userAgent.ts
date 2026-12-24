import { EMPTY_TEXT } from './empty'

// 찾는 순서가 중요하다
// - 모바일(iOS · Android) 전용 토큰을 먼저: iOS Chrome(CriOS)은 'Safari/'를, Android Edge(EdgA)는 'Chrome/'을 같이 가진다
// - Edge · Whale UA에는 'Chrome/'과 'Safari/'가, Chrome UA에는 'Safari/'가 같이 들어 있다
const BROWSERS = [
  { token: 'EdgiOS/', label: 'Edge' },
  { token: 'EdgA/', label: 'Edge' },
  { token: 'CriOS/', label: 'Chrome' },
  { token: 'FxiOS/', label: 'Firefox' },
  { token: 'Edg/', label: 'Edge' },
  { token: 'Whale/', label: 'Whale' },
  { token: 'Firefox/', label: 'Firefox' },
  { token: 'Chrome/', label: 'Chrome' },
  { token: 'Safari/', label: 'Safari' },
] as const

/** User-Agent → 브라우저 이름. 값이 없으면 EMPTY_TEXT, 모르는 브라우저면 '기타' */
export function toBrowserLabel(userAgent: string): string {
  if (!userAgent) return EMPTY_TEXT
  return BROWSERS.find(({ token }) => userAgent.includes(token))?.label ?? '기타'
}
