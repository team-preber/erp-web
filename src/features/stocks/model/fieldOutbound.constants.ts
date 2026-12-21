// src/features/stocks/model/fieldOutbound.constants.ts (새 파일 전체)
import { STOCK_MOVEMENT_REASON_LABEL } from '@/features/stocks/model/stockMovement.constants'

// 출고 사유 (erp-inventory FieldOutboundReason)
export const FIELD_OUTBOUND_REASON = {
  REPAIR: 'REPAIR',
  REPLACEMENT: 'REPLACEMENT',
  INSPECTION: 'INSPECTION',
  OTHER: 'OTHER',
} as const

// 사유 선택지. 문구는 재고 이력(IV-03)과 같은 표를 쓴다
export const FIELD_OUTBOUND_REASON_OPTIONS = Object.values(FIELD_OUTBOUND_REASON).map((value) => ({
  value,
  label: STOCK_MOVEMENT_REASON_LABEL[value] ?? value,
}))

// 등록 방식 (erp-inventory StockInputMethod)
export const STOCK_INPUT_METHOD = {
  BARCODE_SCAN: 'BARCODE_SCAN',
  MANUAL: 'MANUAL',
} as const

export const FIELD_OUTBOUND_MEMO_MAX_LENGTH = 200
export const FIELD_OUTBOUND_LINE_MAX = 100
export const FIELD_OUTBOUND_QUANTITY_MAX = 1_000_000

// 같은 코드를 1초 안에 다시 읽으면 무시한다 (스캐너가 한 번에 두 번 읽는 경우)
export const SCAN_DUPLICATE_IGNORE_MS = 1000

// 화면에서 따로 처리하는 서버 오류 코드
export const FIELD_OUTBOUND_ERROR_CODE = {
  MEMO_REQUIRED: 'FIELD_OUTBOUND_MEMO_REQUIRED',
  ITEM_DUPLICATED: 'FIELD_OUTBOUND_ITEM_DUPLICATED',
  INSUFFICIENT: 'STOCK_INSUFFICIENT',
  ITEM_INACTIVE: 'STOCK_ITEM_INACTIVE',
} as const
