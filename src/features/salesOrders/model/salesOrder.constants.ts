// 판매 주문(지점 주문) 상태. 승인 = 본사 출고, APPROVED = 지점 도착 대기
export const SALES_ORDER_STATUS = {
  REQUESTED: 'REQUESTED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CANCELED: 'CANCELED',
  RECEIVED: 'RECEIVED',
} as const

export type SalesOrderStatus = (typeof SALES_ORDER_STATUS)[keyof typeof SALES_ORDER_STATUS]

export const SALES_ORDER_STATUSES: readonly SalesOrderStatus[] = Object.values(SALES_ORDER_STATUS)

// 상태 배지 색 (배지 글자는 영문 코드 그대로)
export const SALES_ORDER_STATUS_TONE: Record<
  SalesOrderStatus,
  'neutral' | 'success' | 'primary' | 'outline' | 'warning'
> = {
  REQUESTED: 'warning',
  APPROVED: 'primary',
  REJECTED: 'neutral',
  CANCELED: 'outline',
  RECEIVED: 'success',
}

// 라인 긴급도, 주문의 긴급은 서버가 "긴급 라인이 하나라도 있으면 URGENT" 계산해줌
export const URGENCY = {
  NORMAL: 'NORMAL',
  URGENT: 'URGENT',
} as const

export type Urgency = (typeof URGENCY)[keyof typeof URGENCY]

// 서버가 계산해 주는 "지금 이 사용자가 할 수 있는 동작" (availableActions)
export const SALES_ORDER_ACTION = {
  APPROVE: 'APPROVE',
  REJECT: 'REJECT',
  CANCEL: 'CANCEL',
  RECEIVE: 'RECEIVE',
} as const

export type SalesOrderAction = (typeof SALES_ORDER_ACTION)[keyof typeof SALES_ORDER_ACTION]

// 상세 이력의 동작 (요청 등록 포함)
export type SalesOrderHistoryAction = 'REQUEST' | SalesOrderAction

// 반려 사유 (본사)
export const REJECT_REASON = {
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  POLICY_VIOLATION: 'POLICY_VIOLATION',
  DUPLICATE_REQUEST: 'DUPLICATE_REQUEST',
  OTHER: 'OTHER',
} as const

export type RejectReason = (typeof REJECT_REASON)[keyof typeof REJECT_REASON]

// 취소 사유 (본사 · 지점)
export const CANCEL_REASON = {
  BRANCH_WITHDRAWN: 'BRANCH_WITHDRAWN',
  INPUT_ERROR: 'INPUT_ERROR',
  DUPLICATE_REQUEST: 'DUPLICATE_REQUEST',
  STOCK_UNAVAILABLE: 'STOCK_UNAVAILABLE',
  OTHER: 'OTHER',
} as const

export type CancelReason = (typeof CANCEL_REASON)[keyof typeof CANCEL_REASON]

// 이력에 나오는 사유 코드 라벨 (반려 · 취소 공통)
export const SALES_ORDER_REASON_LABEL: Record<RejectReason | CancelReason, string> = {
  OUT_OF_STOCK: '재고 부족',
  POLICY_VIOLATION: '정책 위반',
  DUPLICATE_REQUEST: '중복 요청',
  BRANCH_WITHDRAWN: '지점 철회',
  INPUT_ERROR: '입력 오류',
  STOCK_UNAVAILABLE: '재고 없음',
  OTHER: '기타',
}

// 목록 정렬 (서버가 허용하는 3가지)
export const SALES_ORDER_SORT_OPTIONS = [
  { value: 'requestedAt,desc', label: '최근 요청순' },
  { value: 'desiredArrivalDate,asc', label: '도착 희망일 빠른순' },
  { value: 'urgency,desc', label: '긴급 먼저' },
] as const

export const SALES_ORDER_DEFAULT_SORT = 'requestedAt,desc'

// 화면이 코드로 처리하는 서버 오류 (erp-sales 실제 코드 기준, 접두사 없음)
// 승인 · 반려 · 취소 · 도착(API SO-05~08)은 백엔드 구현 전이라 명세 값이다
export const SALES_ORDER_ERROR_CODE = {
  NOT_FOUND: 'SALES_ORDER_NOT_FOUND',
  INVALID_STATUS: 'INVALID_STATUS',
  VERSION_CONFLICT: 'VERSION_CONFLICT',
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
  MEMO_REQUIRED: 'MEMO_REQUIRED',
  INVALID_ARRIVAL_DATE: 'INVALID_ARRIVAL_DATE',
  DUPLICATE_ITEM: 'DUPLICATE_ITEM',
  TOO_MANY_LINES: 'TOO_MANY_LINES',
  ITEM_UNAVAILABLE: 'ITEM_UNAVAILABLE',
  SHIP_WAREHOUSE_NOT_MAPPED: 'SHIP_WAREHOUSE_NOT_MAPPED',
  INVALID_PERIOD: 'INVALID_PERIOD',
} as const

// 입력 제한 (API SO-04 · SO-06~08)
export const SALES_ORDER_MEMO_MAX_LENGTH = 500
export const SALES_ORDER_MAX_LINES = 50
// 도착 희망일: KST 내일부터 이 일수 이내
export const SALES_ORDER_MAX_ARRIVAL_DAYS = 60
// 목록 페이지 크기 (서버 기본 10, 최대 50)
export const SALES_ORDER_PAGE_SIZE = 10

export const SALES_ORDER_PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
] as const

// 목록 상태 기본값 = 서버 기본값 (반려 · 취소 제외)
export const SALES_ORDER_DEFAULT_STATUSES: readonly SalesOrderStatus[] = [
  SALES_ORDER_STATUS.REQUESTED,
  SALES_ORDER_STATUS.APPROVED,
  SALES_ORDER_STATUS.RECEIVED,
]

// 요청일 기간: 기본 최근 90일, 최대 365일 (서버: 종료일 포함 일수)
export const SALES_ORDER_DEFAULT_DAYS = 90
export const SALES_ORDER_MAX_DAYS = 365

// 검색어 (주문 번호 · 요청자 이름) 최대 길이
export const SALES_ORDER_KEYWORD_MAX_LENGTH = 50
