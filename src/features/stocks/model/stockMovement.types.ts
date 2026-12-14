import type { StockMovementType } from '@/features/stocks/model/stock.constants'

// 서버 DTO

// StockMovementSummaryResponse (목록)
export type StockMovementDto = {
  id: number
  itemSku: string
  itemName: string
  warehouseName: string
  movementType: StockMovementType
  deltaQuantity: number
  referenceNumber: string | null
  createdAt: string
  dayMovementCount: number | null
}

// StockMovementResponse (상세). 지점 직원은 unitPrice,totalAmount 키 X
export type StockMovementDetailDto = {
  id: number
  itemSku: string
  itemName: string
  unit: string
  warehouseName: string
  movementType: StockMovementType
  deltaQuantity: number
  referenceType: string
  referenceId: number | null
  referenceNumber: string | null
  reason: string
  memo: string | null
  actorEmployeeNumber: string | null
  actorName: string | null
  createdAt: string
  inputMethod: string | null
  unitPrice?: number | null
  totalAmount?: number | null
}

// 목록 요청
export type StockMovementListRequest = {
  keyword?: string
  // 재고 조회 상세 패널에서 들어올 때 부품 정확 일치
  itemId?: number
  warehouseId?: number
  movementTypes?: StockMovementType
  startDate: string
  endDate: string
  sort: string
  page: number
  size: number
}

// 화면 모델

export type StockMovement = {
  id: number
  itemSku: string
  itemName: string
  warehouseName: string
  movementType: StockMovementType
  deltaQuantity: number
  referenceNumber: string | null
  createdAt: string
  dayMovementCount: number | null
}

export type StockMovementPage = {
  movements: StockMovement[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type StockMovementDetail = {
  id: number
  itemSku: string
  itemName: string
  unit: string
  warehouseName: string
  movementType: StockMovementType
  deltaQuantity: number
  referenceType: string
  referenceId: number | null
  referenceNumber: string | null
  reason: string
  memo: string | null
  actorEmployeeNumber: string | null
  actorName: string | null
  createdAt: string
  inputMethod: string | null
  // 지점직원이면 false
  hasAmount: boolean
  unitPrice: number | null
  totalAmount: number | null
}
