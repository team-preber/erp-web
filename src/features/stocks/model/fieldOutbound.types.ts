// src/features/stocks/model/fieldOutbound.types.ts (새 파일 전체)
import type {
  FIELD_OUTBOUND_REASON,
  STOCK_INPUT_METHOD,
} from '@/features/stocks/model/fieldOutbound.constants'

export type FieldOutboundReason = (typeof FIELD_OUTBOUND_REASON)[keyof typeof FIELD_OUTBOUND_REASON]
export type StockInputMethod = (typeof STOCK_INPUT_METHOD)[keyof typeof STOCK_INPUT_METHOD]

// --- 요청 (IV-10 POST /stocks/field-outbounds) ---
export type FieldOutboundLineRequest = {
  itemId: number
  quantity: number
  inputMethod: StockInputMethod
}

export type FieldOutboundRequest = {
  reason: FieldOutboundReason
  memo: string | null
  lines: FieldOutboundLineRequest[]
}

// --- 응답 ---
// 금액 필드(unitPrice · lineAmount · totalAmount)는 BRANCH_STAFF면 아예 빠져서 온다
export type FieldOutboundLineDto = {
  movementId: number
  stockId: number
  itemId: number
  itemSku: string
  itemName: string | null
  unit: string | null
  inputMethod: StockInputMethod
  quantity: number
  previousQuantity: number
  newQuantity: number
  safetyQuantity: number | null
  unitPrice?: number
  lineAmount?: number
}

export type FieldOutboundDto = {
  referenceNumber: string
  warehouseId: number
  actorUserId: number
  createdAt: string
  reason: FieldOutboundReason
  memo: string | null
  lines: FieldOutboundLineDto[]
  totalQuantity: number
  totalAmount?: number
}

// --- 화면 모델: 완료 모달에 필요한 만큼만 ---
export type FieldOutboundResult = {
  referenceNumber: string
  itemCount: number
  totalQuantity: number
  totalAmount: number | null
}
