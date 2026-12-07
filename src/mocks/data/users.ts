import { ROLE } from '@/shared/auth/permissions'
import { TENANCY_TYPE, USER_STATUS, type UserDto } from '@/shared/auth/types'

// 서버 DB의 users + user_credentials를 흉내 낸다. password는 응답에 넣지 않는다
export type MockUser = UserDto & { password: string }

const HQ = { tenancyType: TENANCY_TYPE.HQ, tenancyId: 'HQ', tenancyName: '본사' }
const GANGNAM = {
  tenancyType: TENANCY_TYPE.BRANCH,
  tenancyId: 'B001',
  tenancyName: '서울 강남지점',
}

// 목 전용 테스트 비밀번호 (실제 계정과 무관)
const PASSWORD = 'test1234'

// let이 아닌 const 배열이지만 안의 객체는 비밀번호 변경 시 바뀐다 (새로고침하면 처음으로 돌아감)
export const mockUsers: MockUser[] = [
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
  },
  // 대기: 임시 비밀번호 상태 → 로그인하면 AU-02로 가야 함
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
  },
]

export function findMockUser(employeeNo: string): MockUser | undefined {
  return mockUsers.find((user) => user.employeeNo === employeeNo)
}

/** 응답용: password를 뺀 UserDto */
export function toUserDto({ password: _password, ...dto }: MockUser): UserDto {
  return dto
}
