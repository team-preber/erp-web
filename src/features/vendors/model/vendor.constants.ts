// 결제 조건 (서버 권장 코드). 미설정은 null
export const PAYMENT_TERMS = {
  NET_30: 'NET_30',
  NET_45: 'NET_45',
  PREPAID: 'PREPAID',
} as const

export type PaymentTerms = (typeof PAYMENT_TERMS)[keyof typeof PAYMENT_TERMS]

export const PAYMENT_TERMS_LABEL: Record<PaymentTerms, string> = {
  NET_30: '월말 결제 (NET 30)',
  NET_45: '익월 15일 (NET 45)',
  PREPAID: '선결제',
}

// 모달 선택지. 빈 문자열이 '선택 안 함'
export const PAYMENT_TERMS_OPTIONS = [
  { value: '', label: '선택 안 함' },
  { value: PAYMENT_TERMS.NET_30, label: PAYMENT_TERMS_LABEL.NET_30 },
  { value: PAYMENT_TERMS.NET_45, label: PAYMENT_TERMS_LABEL.NET_45 },
  { value: PAYMENT_TERMS.PREPAID, label: PAYMENT_TERMS_LABEL.PREPAID },
] as const

// 목록 상태 필터. 화면 표시는 활성/비활성
export const VENDOR_STATUS_FILTER = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  ALL: 'all',
} as const

export type VendorStatusFilter = (typeof VENDOR_STATUS_FILTER)[keyof typeof VENDOR_STATUS_FILTER]

export const VENDOR_STATUS_FILTER_OPTIONS = [
  { value: VENDOR_STATUS_FILTER.ACTIVE, label: '활성' },
  { value: VENDOR_STATUS_FILTER.INACTIVE, label: '비활성' },
  { value: VENDOR_STATUS_FILTER.ALL, label: '상태 전체' },
] as const

// 부품 영역 필터의 '전체'. 나머지 값은 대분류 id 문자열
export const VENDOR_CATEGORY_ALL = 'all'

// 서버 sort 필드명을 그대로 URL에 쓴다 (sort=code,asc)
export const VENDOR_SORT_FIELD = {
  CODE: 'code',
  NAME: 'name',
  LAST_CONFIRMED_AT: 'lastConfirmedAt',
} as const

export type VendorSortField = (typeof VENDOR_SORT_FIELD)[keyof typeof VENDOR_SORT_FIELD]
export type SortDirection = 'asc' | 'desc'

// 정렬을 풀면 서버 기본값(code ASC)으로 돌아간다
export const VENDOR_DEFAULT_SORT = 'code,asc'

export const VENDOR_PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
] as const

export const VENDOR_DEFAULT_PAGE_SIZE = 20

// 처음 들어올 때, 초기화할 때: 부품 영역 전체, 활성, 코드순
// URL 값은 아무 문자열이나 올 수 있어 string으로 두고, ViewModel에서 허용 값인지 확인한다
export const VENDOR_LIST_DEFAULT_PARAMS = {
  q: '',
  category: VENDOR_CATEGORY_ALL as string,
  status: VENDOR_STATUS_FILTER.ACTIVE as string,
  sort: VENDOR_DEFAULT_SORT,
  page: 1,
  size: VENDOR_DEFAULT_PAGE_SIZE,
}

// 목록에서 담당 부품 영역은 칩 2개까지, 나머지는 +N
export const VENDOR_CATEGORY_CHIP_MAX = 2

export const VENDOR_KEYWORD_MAX_LENGTH = 50
export const VENDOR_NAME_MAX_LENGTH = 50
export const VENDOR_CONTACT_NAME_MAX_LENGTH = 20
export const VENDOR_PHONE_MAX_LENGTH = 30
export const VENDOR_EMAIL_MAX_LENGTH = 255
export const VENDOR_ADDRESS_MAX_LENGTH = 255
export const VENDOR_MEMO_MAX_LENGTH = 300

// 서버 오류 코드
export const VENDOR_ERROR_CODE = {
  NOT_FOUND: 'VENDOR_NOT_FOUND',
  CATEGORY_NOT_FOUND: 'CATEGORY_NOT_FOUND',
} as const

// 상세 거래 이력: 10건씩, 상태 칩 '전체'는 status 생략
export const VENDOR_PURCHASE_ORDER_PAGE_SIZE = 10
export const VENDOR_HISTORY_STATUS_ALL = 'all'

// 상세 화면 URL 값 (거래 이력 상태 칩, 페이지)
export const VENDOR_DETAIL_DEFAULT_PARAMS = {
  status: VENDOR_HISTORY_STATUS_ALL as string,
  page: 1,
}
