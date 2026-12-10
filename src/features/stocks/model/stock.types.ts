import type { StockMovementType, StockStatus } from '@/features/stocks/model/stock.constants'
import type { WarehouseType } from '@/features/warehouses/model/warehouse.constants'

// 서버 DTO

// StockSummaryResponse (재고 행 = 부품 × 창고)
export type StockSummaryDto = {
  id: number
  itemId: number
  itemSku: string
  itemName: string
  warehouseId: number
  warehouseName: string
  currentQuantity: number
  safetyQuantity: number
  status: StockStatus
  lastAdjustedAt: string | null
}

// 창고 필터는 화면에서 하나만 고르므로 id 하나만 보냄
export type StockListRequest = {
  keyword?: string
  warehouseIds?: number
  status?: StockStatus
  sort: string
  page: number
  size: number
}

// KPI 집계 (권한 범위 전체 기준)
export type StockOverviewDto = {
  totalSkuCount: number
  lowStockCount: number
  outOfStockCount: number
  recentAdjustmentCount: number
}

// WarehouseStockResponse
export type WarehouseStockDto = {
  id: number
  warehouseId: number
  warehouseName: string
  warehouseType: WarehouseType
  currentQuantity: number
  safetyQuantity: number
  status: StockStatus
}

// StockMovementSummaryResponse
export type StockMovementSummaryDto = {
  id: number
  warehouseName: string
  movementType: StockMovementType
  deltaQuantity: number
  createdAt: string
}

// ItemStockDetailResponse
export type ItemStockDetailDto = {
  itemId: number
  itemSku: string
  itemName: string
  itemActive: boolean
  categoryPath: string[]
  totalCurrentQuantity: number
  totalSafetyQuantity: number
  warehouses: WarehouseStockDto[]
  recentMovements: StockMovementSummaryDto[]
}

// 화면 모델

export type Stock = {
  id: number
  itemId: number
  itemSku: string
  itemName: string
  warehouseId: number
  warehouseName: string
  currentQuantity: number
  safetyQuantity: number
  status: StockStatus
  lastAdjustedAt: string | null
}

export type StockPage = {
  stocks: Stock[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type StockOverview = {
  totalSkuCount: number
  lowStockCount: number
  outOfStockCount: number
  recentAdjustmentCount: number
}

export type WarehouseStock = {
  id: number
  warehouseId: number
  warehouseName: string
  isHq: boolean
  currentQuantity: number
  safetyQuantity: number
  status: StockStatus
}

export type StockMovementSummary = {
  id: number
  warehouseName: string
  movementType: StockMovementType
  deltaQuantity: number
  createdAt: string
}

export type ItemStockDetail = {
  itemId: number
  itemSku: string
  itemName: string
  isItemActive: boolean
  categoryPath: string[]
  totalCurrentQuantity: number
  totalSafetyQuantity: number
  warehouses: WarehouseStock[]
  recentMovements: StockMovementSummary[]
}
