import {
  STOCK_MOVEMENT_TYPE,
  STOCK_MOVEMENT_TYPE_LABEL,
  type StockMovementType,
} from '@/features/stocks/model/stock.constants'

// 전체는 파라미터 생략. 출고는 서버에서 현장 출고까지 포함해서
export const STOCK_MOVEMENT_TYPE_FILTER = {
  ALL: 'all',
  ...STOCK_MOVEMENT_TYPE,
} as const

export type StockMovementTypeFilter =
  (typeof STOCK_MOVEMENT_TYPE_FILTER)[keyof typeof STOCK_MOVEMENT_TYPE_FILTER]

export const STOCK_MOVEMENT_TYPE_FILTER_OPTIONS = [
  { value: STOCK_MOVEMENT_TYPE_FILTER.ALL, label: '유형 전체' },
  { value: STOCK_MOVEMENT_TYPE.INBOUND, label: STOCK_MOVEMENT_TYPE_LABEL.INBOUND },
  { value: STOCK_MOVEMENT_TYPE.OUTBOUND, label: STOCK_MOVEMENT_TYPE_LABEL.OUTBOUND },
  { value: STOCK_MOVEMENT_TYPE.FIELD_OUTBOUND, label: STOCK_MOVEMENT_TYPE_LABEL.FIELD_OUTBOUND },
  { value: STOCK_MOVEMENT_TYPE.ADJUST, label: STOCK_MOVEMENT_TYPE_LABEL.ADJUST },
] as const satisfies readonly {
  value: StockMovementTypeFilter | StockMovementType
  label: string
}[]

// 열 제목 정렬 필드
export const STOCK_MOVEMENT_SORT_FIELD = {
  CREATED_AT: 'createdAt',
  ITEM_NAME: 'itemName',
  WAREHOUSE_NAME: 'warehouseName',
  MOVEMENT_TYPE: 'movementType',
  DELTA_QUANTITY: 'deltaQuantity',
} as const

export type StockMovementSortField =
  (typeof STOCK_MOVEMENT_SORT_FIELD)[keyof typeof STOCK_MOVEMENT_SORT_FIELD]

export const STOCK_MOVEMENT_DEFAULT_SORT = 'createdAt,desc'

export const STOCK_MOVEMENT_PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
] as const

export const STOCK_MOVEMENT_DEFAULT_PAGE_SIZE = 50

// 기본 조회 기간 30일, 최대 조회 기간 1년
export const STOCK_MOVEMENT_DEFAULT_DAYS = 30
export const STOCK_MOVEMENT_MAX_DAYS = 365

export const STOCK_MOVEMENT_KEYWORD_MAX_LENGTH = 50

// 원천 유형
export const STOCK_REFERENCE_TYPE = {
  PURCHASE_ORDER: 'PURCHASE_ORDER',
  SALES_ORDER: 'SALES_ORDER',
  FIELD_OUTBOUND: 'FIELD_OUTBOUND',
  MANUAL_ADJUSTMENT: 'MANUAL_ADJUSTMENT',
  TRANSFER: 'TRANSFER',
} as const

// 저장된 사유 코드 → 화면 문구
export const STOCK_MOVEMENT_REASON_LABEL: Record<string, string> = {
  // 재고 조정
  MISSING_RECEIPT: '입고 누락',
  DAMAGE: '파손',
  STOCKTAKE: '실사 보정',
  RETURN: '반품',
  // 현장 출고
  REPAIR: '수리',
  REPLACEMENT: '교환',
  INSPECTION: '검사',
  // 공통
  OTHER: '기타',
}

// 현장 출고 사용 사유 배지 색
export const FIELD_OUTBOUND_REASON_TONE: Record<
  string,
  'primary' | 'success' | 'neutral' | 'warning'
> = {
  REPAIR: 'primary',
  REPLACEMENT: 'success',
  INSPECTION: 'neutral',
  OTHER: 'warning',
}

export const STOCK_INPUT_METHOD_LABEL: Record<string, string> = {
  BARCODE_SCAN: '바코드 스캔',
  MANUAL: '수동 입력 (부품코드 직접 입력)',
}

export const UNKNOWN_ACTOR_LABEL = '미확인 작업자'
