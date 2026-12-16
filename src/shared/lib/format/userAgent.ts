// 찾는 순서가 중요하다: Edge · Whale UA에는 'Chrome/'과 'Safari/'가, Chrome UA에는 'Safari/'가 같이 들어 있다
const BROWSERS = [
  { token: 'Edg/', label: 'Edge' },
  { token: 'Whale/', label: 'Whale' },
  { token: 'Firefox/', label: 'Firefox' },
  { token: 'Chrome/', label: 'Chrome' },
  { token: 'Safari/', label: 'Safari' },
] as const

/** User-Agent → 브라우저 이름. 값이 없으면 '—', 모르는 브라우저면 '기타' */
export function toBrowserLabel(userAgent: string): string {
  if (!userAgent) return '—'
  return BROWSERS.find(({ token }) => userAgent.includes(token))?.label ?? '기타'
}
