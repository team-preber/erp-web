import { LIST_DEFAULT_PAGE_SIZE } from '@/shared/constants/pagination'

// 재고 상태 (서버가 현재고,안전재고로 계산)
export const STOCK_STATUS = {
  NORMAL: 'NORMAL',
  LOW: 'LOW',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  OVERSTOCK: 'OVERSTOCK',
} as const

export type StockStatus = (typeof STOCK_STATUS)[keyof typeof STOCK_STATUS]

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = {
  NORMAL: '정상',
  LOW: '부족',
  OUT_OF_STOCK: '없음',
  OVERSTOCK: '과잉',
}

// 상태 필터. 전체는 파라미터를 생략한다
export const STOCK_STATUS_FILTER = {
  ALL: 'all',
  ...STOCK_STATUS,
} as const

export type StockStatusFilter = (typeof STOCK_STATUS_FILTER)[keyof typeof STOCK_STATUS_FILTER]

export const STOCK_STATUS_FILTER_OPTIONS = [
  { value: STOCK_STATUS_FILTER.ALL, label: '재고 상태 전체' },
  { value: STOCK_STATUS_FILTER.NORMAL, label: STOCK_STATUS_LABEL.NORMAL },
  { value: STOCK_STATUS_FILTER.LOW, label: STOCK_STATUS_LABEL.LOW },
  { value: STOCK_STATUS_FILTER.OUT_OF_STOCK, label: STOCK_STATUS_LABEL.OUT_OF_STOCK },
  { value: STOCK_STATUS_FILTER.OVERSTOCK, label: STOCK_STATUS_LABEL.OVERSTOCK },
] as const

// 열 제목 정렬 필드
export const STOCK_SORT_FIELD = {
  ITEM_SKU: 'itemSku',
  ITEM_NAME: 'itemName',
  WAREHOUSE_NAME: 'warehouseName',
  CURRENT_QUANTITY: 'currentQuantity',
  SAFETY_QUANTITY: 'safetyQuantity',
  STATUS: 'status',
  LAST_ADJUSTED_AT: 'lastAdjustedAt',
} as const

export type StockSortField = (typeof STOCK_SORT_FIELD)[keyof typeof STOCK_SORT_FIELD]
export type SortDirection = 'asc' | 'desc'

// 정렬을 풀면 부품명 오름차순 (서버 기본값)
export const STOCK_DEFAULT_SORT = 'itemName,asc'

// 정렬 드롭다운. 열 제목으로 고른 정렬은 열 제목 기준으로 보여 준다
export const STOCK_SORT_CUSTOM = 'custom'

export const STOCK_SORT_OPTIONS = [
  { value: STOCK_DEFAULT_SORT, label: '정렬: 부품명 오름차순' },
  // 상태(없음 → 부족 → 정상 → 과잉) + 현재고/안전재고 비율에 따라서
  { value: 'shortagePriority,asc', label: '정렬: 안전재고 대비 (부족 우선)' },
  { value: 'lastAdjustedAt,desc', label: '정렬: 최근 조정일순' },
] as const

export const STOCK_SORT_CUSTOM_OPTION = { value: STOCK_SORT_CUSTOM, label: '정렬: 열 제목 기준' }

export const STOCK_KEYWORD_MAX_LENGTH = 50

// URL 값은 아무 문자열이나 올 수 있어 string으로 두고, ViewModel에서 허용 값인지 확인
// warehouse: 창고 id 하나 (빈 문자열 = 권역/지점 전체)
export const STOCK_LIST_DEFAULT_PARAMS = {
  q: '',
  warehouse: '',
  status: STOCK_STATUS_FILTER.ALL as string,
  sort: STOCK_DEFAULT_SORT,
  page: 1,
  size: LIST_DEFAULT_PAGE_SIZE,
}

// 입고,출고,현장 출고,조정
export const STOCK_MOVEMENT_TYPE = {
  INBOUND: 'INBOUND',
  OUTBOUND: 'OUTBOUND',
  FIELD_OUTBOUND: 'FIELD_OUTBOUND',
  ADJUST: 'ADJUST',
} as const

export type StockMovementType = (typeof STOCK_MOVEMENT_TYPE)[keyof typeof STOCK_MOVEMENT_TYPE]

export const STOCK_MOVEMENT_TYPE_LABEL: Record<StockMovementType, string> = {
  INBOUND: '입고',
  OUTBOUND: '출고',
  FIELD_OUTBOUND: '현장 출고',
  ADJUST: '조정',
}

// 재고 조정 유형
export const STOCK_ADJUSTMENT_TYPE = {
  INCREASE: 'INCREASE',
  DECREASE: 'DECREASE',
  SET: 'SET',
} as const

export type StockAdjustmentType = (typeof STOCK_ADJUSTMENT_TYPE)[keyof typeof STOCK_ADJUSTMENT_TYPE]

export const STOCK_ADJUSTMENT_TYPE_CHOICES = [
  { value: STOCK_ADJUSTMENT_TYPE.INCREASE, label: '증가 (+)' },
  { value: STOCK_ADJUSTMENT_TYPE.DECREASE, label: '감소 (−)' },
  { value: STOCK_ADJUSTMENT_TYPE.SET, label: '직접 입력' },
] as const

// 재고 조정 사유
export const STOCK_ADJUSTMENT_REASON = {
  MISSING_RECEIPT: 'MISSING_RECEIPT',
  DAMAGE: 'DAMAGE',
  STOCKTAKE: 'STOCKTAKE',
  RETURN: 'RETURN',
  OTHER: 'OTHER',
} as const

export type StockAdjustmentReason =
  (typeof STOCK_ADJUSTMENT_REASON)[keyof typeof STOCK_ADJUSTMENT_REASON]

export const STOCK_ADJUSTMENT_REASON_OPTIONS = [
  { value: STOCK_ADJUSTMENT_REASON.MISSING_RECEIPT, label: '입고 누락' },
  { value: STOCK_ADJUSTMENT_REASON.DAMAGE, label: '파손' },
  { value: STOCK_ADJUSTMENT_REASON.STOCKTAKE, label: '실사 보정' },
  { value: STOCK_ADJUSTMENT_REASON.RETURN, label: '반품' },
  { value: STOCK_ADJUSTMENT_REASON.OTHER, label: '기타' },
] as const

// 수량 빠른 입력 (증가,감소만)
export const STOCK_ADJUSTMENT_QUICK_ADDS = [10, 50, 100] as const

export const STOCK_ADJUSTMENT_QUANTITY_MAX = 1_000_000
export const STOCK_ADJUSTMENT_MEMO_MAX_LENGTH = 500

// 재고 조정 서버 오류 코드 (erp-inventory StockErrorCode, WarehouseErrorCode 기준)
export const STOCK_ERROR_CODE = {
  QUANTITY_ZERO: 'STOCK_ADJUSTMENT_QUANTITY_ZERO',
  QUANTITY_OUT_OF_RANGE: 'STOCK_QUANTITY_OUT_OF_RANGE',
  NO_CHANGE: 'STOCK_ADJUSTMENT_NO_CHANGE',
  BELOW_RESERVED: 'STOCK_BELOW_RESERVED',
  MEMO_REQUIRED: 'STOCK_ADJUSTMENT_MEMO_REQUIRED',
  ITEM_INACTIVE: 'STOCK_ITEM_INACTIVE',
  WAREHOUSE_INACTIVE: 'STOCK_WAREHOUSE_INACTIVE',
  ITEM_NOT_FOUND: 'STOCK_ITEM_NOT_FOUND',
  WAREHOUSE_NOT_FOUND: 'WAREHOUSE_NOT_FOUND',
  VERSION_CONFLICT: 'STOCK_VERSION_CONFLICT',
  IDEMPOTENCY_KEY_REUSED: 'IDEMPOTENCY_KEY_REUSED',
} as const
