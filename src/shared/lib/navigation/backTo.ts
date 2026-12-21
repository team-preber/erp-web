// 다른 화면에서 들어올 때 '취소' · '뒤로' 버튼이 돌아갈 곳을 라우터 state로 넘긴다
// (예: 대시보드 → 발주 상세의 '←'가 목록 대신 대시보드로)
export type BackToState = { backTo: string }

export function withBackTo(path: string): BackToState {
  return { backTo: path }
}

// state의 backTo. 앱 안 경로('/'로 시작, '//' 제외)만 받고, 없으면 null
export function readBackTo(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('backTo' in state)) return null
  const { backTo } = state as { backTo: unknown }
  if (typeof backTo !== 'string' || !backTo.startsWith('/') || backTo.startsWith('//')) {
    return null
  }
  return backTo
}
