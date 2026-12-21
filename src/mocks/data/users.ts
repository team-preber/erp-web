import { mockWarehouses } from '@/mocks/data/warehouses'
import { isBranchRole, ROLE, type Role } from '@/shared/auth/permissions'
import { TENANCY_TYPE, USER_STATUS, type UserStatus } from '@/shared/auth/types'

// 서버 DB의 users + user_credentials를 흉내 낸다. password는 응답에 넣지 않는다
export type MockUser = {
  id: number
  employeeNumber: string
  name: string
  position: string | null
  role: Role
  // 지점 창고 ID. 본사는 null. 소속 구분(HQ · BRANCH)은 서버처럼 role로 정한다
  warehouseId: number | null
  // 등록 · 수정 때 저장한 소속명 스냅샷 (본사는 '본사')
  warehouseName: string
  status: UserStatus
  passwordChangeRequired: boolean
  password: string
  createdAt: string
  updatedAt: string
  lastLoginAt: string | null
  passwordChangedAt: string | null
}

export type MockTenancy = Pick<MockUser, 'warehouseId' | 'warehouseName'>

export const MOCK_HQ_TENANCY: MockTenancy = { warehouseId: null, warehouseName: '본사' }

/** 소속이 될 수 있는 건 활성 지점 창고뿐이다 (서버는 Inventory로 확인). 아니면 undefined */
export function findMockBranchTenancy(warehouseId: number): MockTenancy | undefined {
  const warehouse = mockWarehouses.find((candidate) => candidate.id === warehouseId)
  if (!warehouse || warehouse.type !== 'BRANCH' || !warehouse.active) return undefined
  return { warehouseId: warehouse.id, warehouseName: warehouse.name }
}

// 시드용: 지점 창고 목 데이터에서 이름으로 소속을 찾는다
function branchTenancy(name: string): MockTenancy {
  const warehouse = mockWarehouses.find(
    (candidate) => candidate.type === 'BRANCH' && candidate.name === name,
  )
  if (!warehouse) throw new Error(`목 지점 창고가 없습니다: ${name}`)
  return { warehouseId: warehouse.id, warehouseName: warehouse.name }
}

// 시드 사용자를 나눠 둘 지점
const SEED_BRANCH_NAMES = [
  '서울 강남지점',
  '부산 광안리지점',
  '대구 수성지점',
  '광주 상무지점',
  '대전 둔산지점',
]

const HQ = MOCK_HQ_TENANCY
const GANGNAM = branchTenancy(SEED_BRANCH_NAMES[0])

// 목 전용 테스트 비밀번호 (실제 계정과 무관)
const PASSWORD = 'test1234'

/** '2026-01-01' → '2026-01-01T09:00:00+09:00' */
function kst(date: string, time = '09:00') {
  return `${date}T${time}:00+09:00`
}

// 로그인 확인용 페르소나 (역할별 1명 + 대기 1명 + 비활성 1명)
const personaUsers: MockUser[] = [
  {
    id: 1,
    employeeNumber: 'ADMIN',
    name: '관리자',
    position: null,
    role: ROLE.ADMIN,
    ...HQ,
    status: USER_STATUS.ACTIVE,
    passwordChangeRequired: false,
    password: PASSWORD,
    createdAt: kst('2026-01-01'),
    updatedAt: kst('2026-01-01'),
    lastLoginAt: kst('2026-12-08', '08:50'),
    passwordChangedAt: kst('2026-11-02', '10:00'),
  },
  {
    id: 2,
    employeeNumber: 'HQ001',
    name: '김영희',
    position: '과장',
    role: ROLE.HQ_MANAGER,
    ...HQ,
    status: USER_STATUS.ACTIVE,
    passwordChangeRequired: false,
    password: PASSWORD,
    createdAt: kst('2026-01-01'),
    updatedAt: kst('2026-03-10'),
    lastLoginAt: kst('2026-12-08', '09:12'),
    passwordChangedAt: kst('2026-11-20', '14:30'),
  },
  {
    id: 3,
    employeeNumber: 'HQ002',
    name: '박철수',
    position: '대리',
    role: ROLE.HQ_STAFF,
    ...HQ,
    status: USER_STATUS.ACTIVE,
    passwordChangeRequired: false,
    password: PASSWORD,
    createdAt: kst('2026-02-15'),
    updatedAt: kst('2026-02-15'),
    lastLoginAt: kst('2026-12-07', '17:40'),
    passwordChangedAt: kst('2026-10-05', '09:10'),
  },
  {
    id: 4,
    employeeNumber: 'BR001',
    name: '이상철',
    position: '점장',
    role: ROLE.BRANCH_MANAGER,
    ...GANGNAM,
    status: USER_STATUS.ACTIVE,
    passwordChangeRequired: false,
    password: PASSWORD,
    createdAt: kst('2026-03-01'),
    updatedAt: kst('2026-03-01'),
    lastLoginAt: kst('2026-12-08', '08:30'),
    passwordChangedAt: kst('2026-11-28', '18:00'),
  },
  {
    id: 5,
    employeeNumber: 'BR003',
    name: '한미영',
    position: '정비사',
    role: ROLE.BRANCH_STAFF,
    ...GANGNAM,
    status: USER_STATUS.ACTIVE,
    passwordChangeRequired: false,
    password: PASSWORD,
    createdAt: kst('2026-04-25'),
    updatedAt: kst('2026-04-25'),
    lastLoginAt: kst('2026-12-06', '11:05'),
    passwordChangedAt: kst('2026-09-14', '11:20'),
  },
  // 대기: 임시 비밀번호 상태 → 로그인하면 AU-02로 강제 이동
  {
    id: 6,
    employeeNumber: 'BR004',
    name: '윤서연',
    position: '사원',
    role: ROLE.BRANCH_STAFF,
    ...GANGNAM,
    status: USER_STATUS.PENDING,
    passwordChangeRequired: true,
    password: 'temp1234',
    createdAt: kst('2026-12-01'),
    updatedAt: kst('2026-12-01'),
    lastLoginAt: null,
    passwordChangedAt: null,
  },
  // 비활성: 로그인 거부
  {
    id: 7,
    employeeNumber: 'HQ003',
    name: '최준호',
    position: '주임',
    role: ROLE.HQ_STAFF,
    ...HQ,
    status: USER_STATUS.INACTIVE,
    passwordChangeRequired: false,
    password: PASSWORD,
    createdAt: kst('2026-02-01'),
    updatedAt: kst('2026-07-01'),
    lastLoginAt: kst('2026-06-30', '16:10'),
    passwordChangedAt: kst('2026-06-30', '16:00'),
  },
]

// US-01 페이지 · 필터 확인용 지점 사용자 18명
const EXTRA_NAMES = [
  '강민수',
  '고은지',
  '김도윤',
  '김하린',
  '남궁민',
  '문서준',
  '박지아',
  '서예린',
  '손태호',
  '송지후',
  '오세영',
  '유하은',
  '이준서',
  '임채원',
  '장도현',
  '정수아',
  '조민재',
  '최유나',
]
const EXTRA_POSITIONS = ['사원', '주임', '대리', '정비사']

const extraUsers: MockUser[] = EXTRA_NAMES.map((name, index) => {
  const createdAt = kst(`2026-0${5 + (index % 4)}-${String((index % 27) + 1).padStart(2, '0')}`)
  return {
    id: 8 + index,
    employeeNumber: `BR${String(10 + index).padStart(3, '0')}`,
    name,
    position: EXTRA_POSITIONS[index % EXTRA_POSITIONS.length],
    role: index % 5 === 0 ? ROLE.BRANCH_MANAGER : ROLE.BRANCH_STAFF,
    ...branchTenancy(SEED_BRANCH_NAMES[index % SEED_BRANCH_NAMES.length]),
    status: index % 7 === 6 ? USER_STATUS.INACTIVE : USER_STATUS.ACTIVE,
    passwordChangeRequired: false,
    password: PASSWORD,
    createdAt,
    updatedAt: createdAt,
    lastLoginAt: kst('2026-12-05', '10:00'),
    passwordChangedAt: createdAt,
  }
})

// const 배열이지만 안의 객체와 배열 내용은 핸들러가 바꾼다 (새로고침하면 처음으로 돌아감)
export const mockUsers: MockUser[] = [...personaUsers, ...extraUsers]

export function findMockUser(employeeNumber: string): MockUser | undefined {
  return mockUsers.find((user) => user.employeeNumber === employeeNumber)
}

export function findMockUserById(userId: number): MockUser | undefined {
  return mockUsers.find((user) => user.id === userId)
}

export function nextMockUserId(): number {
  return Math.max(...mockUsers.map((user) => user.id)) + 1
}

/** 응답의 소속 필드. 소속 구분은 저장하지 않고 role로 정한다 */
export function toMockTenancyDto(user: MockUser) {
  return {
    tenancyType: isBranchRole(user.role) ? TENANCY_TYPE.BRANCH : TENANCY_TYPE.HQ,
    warehouseId: user.warehouseId,
    warehouseName: user.warehouseName,
  }
}

/** 마지막 활성 ADMIN인지. 서버는 이 계정의 역할 변경 · 비활성화를 409 LAST_ADMIN으로 막는다 */
export function isLastActiveAdmin(user: MockUser): boolean {
  if (user.role !== ROLE.ADMIN || user.status !== USER_STATUS.ACTIVE) return false
  return !mockUsers.some(
    (other) =>
      other.id !== user.id && other.role === ROLE.ADMIN && other.status === USER_STATUS.ACTIVE,
  )
}

// --- 로그인 기록 (US-02 · US-06) ---

type MockLoginHistory = {
  userId: number
  loggedInAt: string
  ipAddress: string | null
  userAgent: string | null
}

const MOCK_IP = '127.0.0.1'
const CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const EDGE_UA = `${CHROME_UA} Edg/131.0.0.0`

// 마지막 로그인이 있는 사용자는 그 기록으로 시작한다. ADMIN은 브라우저 표시 확인용으로 몇 건 더
const mockLoginHistories: MockLoginHistory[] = [
  ...mockUsers.flatMap((user) =>
    user.lastLoginAt === null
      ? []
      : [
          {
            userId: user.id,
            loggedInAt: user.lastLoginAt,
            ipAddress: MOCK_IP,
            userAgent: CHROME_UA,
          },
        ],
  ),
  { userId: 1, loggedInAt: kst('2026-12-05', '18:20'), ipAddress: '10.0.0.24', userAgent: EDGE_UA },
  { userId: 1, loggedInAt: kst('2026-12-01', '09:02'), ipAddress: null, userAgent: null },
]

/** 로그인 성공을 기록한다 (마지막 로그인 일시 + 기록 한 건) */
export function recordMockLogin(user: MockUser) {
  const loggedInAt = new Date().toISOString()
  user.lastLoginAt = loggedInAt
  // MSW 브라우저 핸들러는 페이지에서 돌아서 navigator를 쓸 수 있다
  mockLoginHistories.push({
    userId: user.id,
    loggedInAt,
    ipAddress: MOCK_IP,
    userAgent: navigator.userAgent,
  })
}

/** 최신순 size건. 응답 모양({ loggedInAt, ipAddress, userAgent })으로 돌려준다 */
export function findMockLoginHistories(userId: number, size: number) {
  return mockLoginHistories
    .filter((history) => history.userId === userId)
    .sort((a, b) => Date.parse(b.loggedInAt) - Date.parse(a.loggedInAt))
    .slice(0, size)
    .map(({ userId: _userId, ...dto }) => dto)
}

/** 로그인 기록 size 파라미터 (기본 5, 1~20). 잘못된 값이면 undefined → 400 */
export function parseLoginHistorySize(value: string | null): number | undefined {
  if (value === null) return 5
  const size = Number(value)
  return Number.isInteger(size) && size >= 1 && size <= 20 ? size : undefined
}
