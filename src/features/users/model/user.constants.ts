import { USER_STATUS, type UserStatus } from '@/shared/auth/types.ts'
import { ROLE, ROLE_LABEL } from '@/shared/auth/permissions.ts'

export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  ACTIVE: '활성',
  INACTIVE: '비활성',
  PENDING: '대기',
}

export const USER_STATUS_TONE: Record<UserStatus, 'success' | 'neutral' | 'warning'> = {
  ACTIVE: 'success',
  INACTIVE: 'neutral',
  PENDING: 'warning',
}

export const USER_STATUS_FILTER_OPTIONS = [
  { value: '', label: '상태 전체' },
  { value: USER_STATUS.ACTIVE, label: USER_STATUS_LABEL.ACTIVE },
  { value: USER_STATUS.INACTIVE, label: USER_STATUS_LABEL.INACTIVE },
  { value: USER_STATUS.PENDING, label: USER_STATUS_LABEL.PENDING },
]

export const USER_ROLE_OPTIONS = Object.values(ROLE).map((role) => ({
  value: role,
  label: ROLE_LABEL[role],
}))

export const USER_ROLE_FILTER_OPTIONS = [{ value: '', label: '권한 전체' }, ...USER_ROLE_OPTIONS]

// US-02 · US-03 직급 선택지 (디자인 기준) 추후 수정
export const USER_POSITIONS = [
  '사원',
  '주임',
  '대리',
  '과장',
  '차장',
  '부장',
  '점장',
  '정비사',
] as const

export const USER_POSITION_OPTIONS = USER_POSITIONS.map((position) => ({
  value: position,
  label: position,
}))

// 소속 선택지의 본사 항목. 서버 값이 아니라 프론트 전용 값이다 (본사 = warehouseId 없음)
// 지점은 활성 지점 창고 목록(warehouses의 useBranchWarehouses)으로 채운다
export const HQ_TENANCY = { id: 'HQ', name: '본사' } as const

export const USER_PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
] as const
export const USER_DEFAULT_PAGE_SIZE = 20

// 서버 sort 필드명을 그대로 URL에 쓴다 (sort=createdAt,desc)
export const USER_SORT_FIELD = {
  EMPLOYEE_NO: 'employeeNumber',
  NAME: 'name',
  CREATED_AT: 'createdAt',
} as const

export const USER_DEFAULT_SORT = 'createdAt,desc' // 가입일 최신순

// 목록 URL 파라미터 기본값. tenancy = 본사 'HQ' 또는 지점 코드
export const USER_LIST_DEFAULT_PARAMS = {
  q: '',
  role: '',
  tenancy: '',
  status: '',
  sort: USER_DEFAULT_SORT,
  page: 1,
  size: USER_DEFAULT_PAGE_SIZE,
}

export const USER_KEYWORD_MAX_LENGTH = 50

// 화면이 코드로 처리하는 서버 오류 (나머지는 서버 문구를 그대로 보여 준다)
export const USER_ERROR_CODE = {
  NOT_FOUND: 'USER_NOT_FOUND',
  DUPLICATE_EMPLOYEE_NUMBER: 'DUPLICATE_EMPLOYEE_NUMBER',
  ROLE_TENANCY_MISMATCH: 'ROLE_TENANCY_MISMATCH',
  INVALID_TENANCY: 'INVALID_TENANCY',
} as const

// US-04 요청 제한
export const USER_EMPLOYEE_NO_MAX_LENGTH = 20
export const USER_NAME_MAX_LENGTH = 50
