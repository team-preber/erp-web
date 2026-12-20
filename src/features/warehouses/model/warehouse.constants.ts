import { LIST_DEFAULT_PAGE_SIZE } from '@/shared/constants/pagination'

// 창고 유형: HQ = 권역 창고, BRANCH = 지점
export const WAREHOUSE_TYPE = {
  HQ: 'HQ',
  BRANCH: 'BRANCH',
} as const

export type WarehouseType = (typeof WAREHOUSE_TYPE)[keyof typeof WAREHOUSE_TYPE]

export const WAREHOUSE_TYPE_LABEL: Record<WarehouseType, string> = {
  HQ: '권역',
  BRANCH: '지점',
}

// 목록 필터
export const WAREHOUSE_TYPE_FILTER = {
  HQ: 'HQ',
  BRANCH: 'BRANCH',
  ALL: 'all',
} as const

export type WarehouseTypeFilter = (typeof WAREHOUSE_TYPE_FILTER)[keyof typeof WAREHOUSE_TYPE_FILTER]

export const WAREHOUSE_TYPE_FILTER_OPTIONS = [
  { value: WAREHOUSE_TYPE_FILTER.ALL, label: '유형 전체' },
  { value: WAREHOUSE_TYPE_FILTER.HQ, label: '권역' },
  { value: WAREHOUSE_TYPE_FILTER.BRANCH, label: '지점' },
] as const

export const WAREHOUSE_STATUS_FILTER = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  ALL: 'all',
} as const

export type WarehouseStatusFilter =
  (typeof WAREHOUSE_STATUS_FILTER)[keyof typeof WAREHOUSE_STATUS_FILTER]

export const WAREHOUSE_STATUS_FILTER_OPTIONS = [
  { value: WAREHOUSE_STATUS_FILTER.ACTIVE, label: '활성' },
  { value: WAREHOUSE_STATUS_FILTER.INACTIVE, label: '비활성' },
  { value: WAREHOUSE_STATUS_FILTER.ALL, label: '상태 전체' },
] as const

// 서버 sort 필드명을 그대로 URL에 쓴다 (sort=code,asc). 정렬 가능한 필드는 code · name · active
export const WAREHOUSE_SORT_FIELD = {
  CODE: 'code',
  NAME: 'name',
  ACTIVE: 'active',
} as const

export type WarehouseSortField = (typeof WAREHOUSE_SORT_FIELD)[keyof typeof WAREHOUSE_SORT_FIELD]
export type SortDirection = 'asc' | 'desc'

// 정렬을 풀면 서버 기본값(code ASC)으로 돌아간다
export const WAREHOUSE_DEFAULT_SORT = 'code,asc'

export const WAREHOUSE_KEYWORD_MAX_LENGTH = 50

// 처음 들어올 때: 유형 전체 · 활성 · 코드순
// URL 값은 아무 문자열이나 올 수 있어 string으로 두고, ViewModel에서 허용 값인지 확인한다
export const WAREHOUSE_LIST_DEFAULT_PARAMS = {
  q: '',
  type: WAREHOUSE_TYPE_FILTER.ALL as string,
  status: WAREHOUSE_STATUS_FILTER.ACTIVE as string,
  sort: WAREHOUSE_DEFAULT_SORT,
  page: 1,
  size: LIST_DEFAULT_PAGE_SIZE,
}

// 권역 상세의 담당 지점 표는 10건씩 스크롤로 이어 받는다
export const WAREHOUSE_BRANCH_PAGE_SIZE = 10

// 서버 오류 코드 (erp-inventory WarehouseErrorCode 기준)
export const WAREHOUSE_ERROR_CODE = {
  NOT_FOUND: 'WAREHOUSE_NOT_FOUND',
  // 소속 권역 창고 누락, 유형 오류 (400)
  INVALID_SUPPLY: 'INVALID_SUPPLY_WAREHOUSE',
  // 소속 권역 창고 없음 (400)
  SUPPLY_NOT_FOUND: 'SUPPLY_WAREHOUSE_NOT_FOUND',
  // 소속 권역 창고 비활성 (409). 비활성 권역에 속한 지점을 다시 활성화할 때도
  SUPPLY_INACTIVE: 'SUPPLY_WAREHOUSE_INACTIVE',
  // 비활성화 불가 (409). 재고만 남아 있으면 비활성화할 수 있다
  HAS_ACTIVE_BRANCHES: 'WAREHOUSE_HAS_ACTIVE_BRANCHES',
  HAS_IN_PROGRESS_PURCHASE_ORDERS: 'WAREHOUSE_HAS_IN_PROGRESS_PURCHASE_ORDERS',
  LAST_ACTIVE_HQ: 'LAST_ACTIVE_HQ_WAREHOUSE',
} as const

// 소속 권역 칸에 붙일 오류
export const WAREHOUSE_SUPPLY_ERROR_CODES: readonly string[] = [
  WAREHOUSE_ERROR_CODE.INVALID_SUPPLY,
  WAREHOUSE_ERROR_CODE.SUPPLY_NOT_FOUND,
  WAREHOUSE_ERROR_CODE.SUPPLY_INACTIVE,
]

export const WAREHOUSE_NAME_MAX_LENGTH = 50
export const WAREHOUSE_ADDRESS_MAX_LENGTH = 200

// 소속 권역 선택지는 활성 권역만, 10건씩 끝까지 받는다
export const WAREHOUSE_HQ_OPTION_PAGE_SIZE = 10

// 재고 화면 창고 필터 선택지는 활성 창고 전체를 50건씩 끝까지 받는다
export const WAREHOUSE_FILTER_OPTION_PAGE_SIZE = 50
