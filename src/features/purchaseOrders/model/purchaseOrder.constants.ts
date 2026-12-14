// 구매 주문 상태 (화면에도 영문 코드 그대로)
export const PURCHASE_ORDER_STATUS = {
  DRAFT: 'DRAFT',
  CONFIRMED: 'CONFIRMED',
  RECEIVED: 'RECEIVED',
  CANCELED: 'CANCELED',
} as const

export type PurchaseOrderStatus = (typeof PURCHASE_ORDER_STATUS)[keyof typeof PURCHASE_ORDER_STATUS]

export const PURCHASE_ORDER_STATUSES: readonly PurchaseOrderStatus[] = [
  PURCHASE_ORDER_STATUS.DRAFT,
  PURCHASE_ORDER_STATUS.CONFIRMED,
  PURCHASE_ORDER_STATUS.RECEIVED,
  PURCHASE_ORDER_STATUS.CANCELED,
]

// 상태 기본 선택 (CANCELED는 직접 켜야 보인다)
export const PURCHASE_ORDER_DEFAULT_STATUSES: readonly PurchaseOrderStatus[] = [
  PURCHASE_ORDER_STATUS.DRAFT,
  PURCHASE_ORDER_STATUS.CONFIRMED,
  PURCHASE_ORDER_STATUS.RECEIVED,
]

// 열 제목 정렬 필드 (납품 창고는 정렬 x)
export const PURCHASE_ORDER_SORT_FIELD = {
  ORDER_NUMBER: 'orderNumber',
  VENDOR_NAME: 'vendorName',
  CREATED_AT: 'createdAt',
  EXPECTED_ARRIVAL_DATE: 'expectedArrivalDate',
  LINE_COUNT: 'lineCount',
  TOTAL_QUANTITY: 'totalQuantity',
  TOTAL_AMOUNT: 'totalAmount',
  STATUS: 'status',
} as const

export type PurchaseOrderSortField =
  (typeof PURCHASE_ORDER_SORT_FIELD)[keyof typeof PURCHASE_ORDER_SORT_FIELD]

export const PURCHASE_ORDER_DEFAULT_SORT = 'createdAt,desc'

// 정렬 드롭다운. 열 제목으로 고른 정렬은 열 제목 기준으로 보여 준다
export const PURCHASE_ORDER_SORT_CUSTOM = 'custom'

export const PURCHASE_ORDER_SORT_OPTIONS = [
  { value: PURCHASE_ORDER_DEFAULT_SORT, label: '정렬: 등록일 최신순' },
  { value: 'expectedArrivalDate,asc', label: '정렬: 도착 예정일 빠른순' },
  { value: 'totalAmount,desc', label: '정렬: 총 금액 높은순' },
] as const

export const PURCHASE_ORDER_SORT_CUSTOM_OPTION = {
  value: PURCHASE_ORDER_SORT_CUSTOM,
  label: '정렬: 열 제목 기준',
}

export const PURCHASE_ORDER_PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
] as const

// 화면 첫 요청은 20건
export const PURCHASE_ORDER_DEFAULT_PAGE_SIZE = 20

// 기본 조회 기간 90일, 최대 조회 기간 1년 (등록일 기준)
export const PURCHASE_ORDER_DEFAULT_DAYS = 90
export const PURCHASE_ORDER_MAX_DAYS = 365

// 도착 예정일 D-n 배지는 7일 이내만
export const PURCHASE_ORDER_SOON_DAYS = 7

export const PURCHASE_ORDER_KEYWORD_MAX_LENGTH = 50
