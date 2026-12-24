// 테스트 계정은 여기서만 가져다 쓴다
// 기본값은 목 계정이고, 실서버에서는 e2e/.env(또는 환경 변수)로 역할마다 사번, 비밀번호를 덮어쓴다
// 예: E2E_HQ_MANAGER_ID=TESTHR1, E2E_HQ_MANAGER_PASSWORD=test1234
const DEFAULT_ACCOUNTS = {
  ADMIN: { employeeNumber: 'ADMIN', affiliation: '관리자' },
  HQ_MANAGER: { employeeNumber: 'HQ001', affiliation: '본사' },
  HQ_STAFF: { employeeNumber: 'HQ002', affiliation: '본사' },
  BRANCH_MANAGER: { employeeNumber: 'BR001', affiliation: '지점' },
  BRANCH_STAFF: { employeeNumber: 'BR003', affiliation: '지점' },
} as const

export type AccountKey = keyof typeof DEFAULT_ACCOUNTS

export type Account = {
  employeeNumber: string
  password: string
  affiliation: string
}

const DEFAULT_PASSWORD = process.env.E2E_PASSWORD ?? 'test1234'

function toAccount(key: AccountKey): Account {
  const { employeeNumber, affiliation } = DEFAULT_ACCOUNTS[key]
  return {
    employeeNumber: process.env[`E2E_${key}_ID`] ?? employeeNumber,
    password: process.env[`E2E_${key}_PASSWORD`] ?? DEFAULT_PASSWORD,
    affiliation,
  }
}

export const ACCOUNT_KEYS = Object.keys(DEFAULT_ACCOUNTS) as AccountKey[]

export const ACCOUNTS = Object.fromEntries(
  ACCOUNT_KEYS.map((key) => [key, toAccount(key)]),
) as Record<AccountKey, Account>

// 역할별 로그인 상태 파일 (auth.setup.ts가 만든다)
export function authFile(account: AccountKey) {
  return `e2e/.auth/${account}.json`
}
