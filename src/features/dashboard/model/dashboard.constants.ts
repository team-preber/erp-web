// 본사 대시보드 처리 대기 목록의 페이지당 기본 건수
export const PENDING_ORDER_DEFAULT_PAGE_SIZE = 10

// DA-04 조회 기간 (서울 날짜, 최근 7일은 오늘 포함)
export const FIELD_OUTBOUND_PERIOD = {
  TODAY: 'TODAY',
  LAST_7_DAYS: 'LAST_7_DAYS',
} as const
export type FieldOutboundPeriod = (typeof FIELD_OUTBOUND_PERIOD)[keyof typeof FIELD_OUTBOUND_PERIOD]

export const FIELD_OUTBOUND_PERIOD_LABEL: Record<FieldOutboundPeriod, string> = {
  TODAY: '오늘',
  LAST_7_DAYS: '최근 7일',
}

// 현장 출고 사용 사유 (문구는 명세 기준)
export const FIELD_OUTBOUND_REASON = {
  REPAIR: 'REPAIR',
  REPLACEMENT: 'REPLACEMENT',
  INSPECTION: 'INSPECTION',
  OTHER: 'OTHER',
} as const
export type FieldOutboundReason = (typeof FIELD_OUTBOUND_REASON)[keyof typeof FIELD_OUTBOUND_REASON]

export const FIELD_OUTBOUND_REASON_LABEL: Record<FieldOutboundReason, string> = {
  REPAIR: '수리',
  REPLACEMENT: '교체',
  INSPECTION: '점검',
  OTHER: '기타',
}

// 사유 배지 색 (shared Badge tone). 수리 남색, 교체 초록, 점검 회색, 기타 주황
export const FIELD_OUTBOUND_REASON_TONE: Record<
  FieldOutboundReason,
  'primary' | 'success' | 'neutral' | 'warning'
> = {
  REPAIR: 'primary',
  REPLACEMENT: 'success',
  INSPECTION: 'neutral',
  OTHER: 'warning',
}

// DA-05 행 상태
export const LOW_STOCK_STATUS = {
  LOW: 'LOW',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
} as const
export type LowStockStatus = (typeof LOW_STOCK_STATUS)[keyof typeof LOW_STOCK_STATUS]
