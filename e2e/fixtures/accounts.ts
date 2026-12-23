// 테스트 계정은 여기서만 가져다 쓴다
// 비밀번호: 목 계정은 test1234, 실서버 시드 계정은 E2E_PASSWORD로 넘긴다
export const ACCOUNTS = {
  ADMIN: { employeeNumber: 'ADMIN', affiliation: '관리자' },
  HQ_MANAGER: { employeeNumber: 'HQ001', affiliation: '본사' },
  HQ_STAFF: { employeeNumber: 'HQ002', affiliation: '본사' },
  BRANCH_MANAGER: { employeeNumber: 'BR001', affiliation: '지점' },
  BRANCH_STAFF: { employeeNumber: 'BR003', affiliation: '지점' },
} as const

export type AccountKey = keyof typeof ACCOUNTS

export const PASSWORD = process.env.E2E_PASSWORD ?? 'test1234'

// 역할별 로그인 상태 파일 (auth.setup.ts가 만든다)
export function authFile(account: AccountKey) {
  return `e2e/.auth/${account}.json`
}
