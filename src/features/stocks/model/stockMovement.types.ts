import type { StockMovementType } from '@/features/stocks/model/stock.constants'
import type { WarehouseType } from '@/features/warehouses/model/warehouse.constants'

// 서버 DTO

// StockMovementResponse
export type StockMovementDto = {
  id: number
  stockId: number
  itemSku: string
  itemName: string
  unit: string
  warehouseId: number
  warehouseCode: string
  warehouseName: string
  warehouseType: WarehouseType
  movementType: StockMovementType
  deltaQuantity: number
  referenceType: string
  referenceId: number | null
  referenceNumber: string | null
  reason: string
  memo: string | null
  actorName: string | null
  createdAt: string
  dayMovementCount: number | null
}

// StockMovementDetailResponse
export type StockMovementDetailDto = Omit<StockMovementDto, 'dayMovementCount'> & {
  previousQuantity: number
  newQuantity: number
  actorUserId: number
  actorEmployeeNumber: string | null
  inputMethod: string | null
  unitPrice?: number | null
  totalAmount?: number | null
}

// 목록 요청
export type StockMovementListRequest = {
  keyword?: string
  itemSku?: string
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
  unit: string
  warehouseName: string
  movementType: StockMovementType
  deltaQuantity: number
  referenceType: string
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
  warehouseCode: string
  warehouseName: string
  movementType: StockMovementType
  deltaQuantity: number
  previousQuantity: number
  newQuantity: number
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
