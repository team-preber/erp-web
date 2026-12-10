import { ROLE } from '@/shared/auth/permissions'
import { TENANCY_TYPE, USER_STATUS, type UserDto } from '@/shared/auth/types'

// 서버 DB의 users + user_credentials를 흉내 낸다. password는 응답에 넣지 않는다
export type MockUser = UserDto & {
  password: string
  createdAt: string
  updatedAt: string
  lastLoginAt: string | null
  passwordChangedAt: string | null
}

type MockTenancy = Pick<UserDto, 'tenancyType' | 'tenancyId' | 'tenancyName'>
type MockBranch = { id: string; name: string }

// U2 지점 목록. id = 지점 코드(tenancyId)
export const mockBranches: MockBranch[] = [
  { id: 'B001', name: '서울 강남지점' },
  { id: 'B002', name: '부산 광안리지점' },
  { id: 'B003', name: '대구 수성지점' },
  { id: 'B004', name: '광주 상무지점' },
  { id: 'B005', name: '대전 둔산지점' },
]

const HQ: MockTenancy = { tenancyType: TENANCY_TYPE.HQ, tenancyId: 'HQ', tenancyName: '본사' }

function branchTenancy(branch: MockBranch): MockTenancy {
  return { tenancyType: TENANCY_TYPE.BRANCH, tenancyId: branch.id, tenancyName: branch.name }
}

const GANGNAM = branchTenancy(mockBranches[0])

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
    employeeNo: 'ADMIN',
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
    employeeNo: 'HQ001',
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
    employeeNo: 'HQ002',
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
    employeeNo: 'BR001',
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
    employeeNo: 'BR003',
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
    employeeNo: 'BR004',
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
    employeeNo: 'HQ003',
    name: '최준호',
    position: '주임',
    role: ROLE.HQ_STAFF,
    ...HQ,
    status: USER_STATUS.SUSPENDED,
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
    employeeNo: `BR${String(10 + index).padStart(3, '0')}`,
    name,
    position: EXTRA_POSITIONS[index % EXTRA_POSITIONS.length],
    role: index % 5 === 0 ? ROLE.BRANCH_MANAGER : ROLE.BRANCH_STAFF,
    ...branchTenancy(mockBranches[index % mockBranches.length]),
    status: index % 7 === 6 ? USER_STATUS.SUSPENDED : USER_STATUS.ACTIVE,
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

export function findMockUser(employeeNo: string): MockUser | undefined {
  return mockUsers.find((user) => user.employeeNo === employeeNo)
}

export function findMockUserById(userId: number): MockUser | undefined {
  return mockUsers.find((user) => user.id === userId)
}

export function nextMockUserId(): number {
  return Math.max(...mockUsers.map((user) => user.id)) + 1
}

/** 등록 · 수정 요청의 소속을 저장할 값으로 바꾼다. 없는 지점이면 undefined */
export function findMockTenancy(tenancyType: string, tenancyId: string): MockTenancy | undefined {
  if (tenancyType === TENANCY_TYPE.HQ) return HQ
  const branch = mockBranches.find((candidate) => candidate.id === tenancyId)
  return branch && branchTenancy(branch)
}

/** 로그인 · refresh 응답용: 비밀번호 · 날짜를 뺀 UserDto */
export function toUserDto({
  password: _password,
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  lastLoginAt: _lastLoginAt,
  passwordChangedAt: _passwordChangedAt,
  ...dto
}: MockUser): UserDto {
  return dto
}

/** U1 응답용: UserDto + 가입일 · 비밀번호 변경일 */
export function toMyProfileDto(user: MockUser) {
  return {
    ...toUserDto(user),
    createdAt: user.createdAt,
    passwordChangedAt: user.passwordChangedAt,
  }
}

/** M1~M5 응답용: UserDto + 관리용 날짜 */
export function toAdminUserDto(user: MockUser) {
  return {
    ...toUserDto(user),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
    passwordChangedAt: user.passwordChangedAt,
  }
}
