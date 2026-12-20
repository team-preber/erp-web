import type {
  FieldOutboundPeriod,
  FieldOutboundReason,
  LowStockStatus,
} from '@/features/dashboard/model/dashboard.constants'

// ── 서버 DTO (DA-04) ──
type FieldOutboundMovementDto = {
  movementId: number
  createdAt: string // UTC Instant
  itemId: number
  itemSku: string
  itemName: string | null
  unit: string | null
  quantity: number
  reason: FieldOutboundReason
  memo: string | null
  workOrderNumber: string
  actorUserId: number
  actorEmployeeNumber: string
  actorName: string
  amount: number | null // BRANCH_STAFF는 null
}

export type BranchFieldOutboundDto = {
  period: FieldOutboundPeriod
  startDate: string
  endDate: string
  kpi: {
    todayWorkOrderCount: number
    todayTotalQuantity: number
    last7DaysWorkOrderCount: number
  }
  summary: {
    workOrderCount: number
    totalQuantity: number
    reasonCounts: Record<FieldOutboundReason, number>
    totalAmount: number | null
  }
  movements: FieldOutboundMovementDto[]
  hasMore: boolean
}

// ── 서버 DTO (DA-05) ──
type LowStockItemDto = {
  stockId: number
  itemId: number
  itemSku: string
  itemName: string | null
  unit: string | null
  currentQuantity: number
  safetyQuantity: number
  status: LowStockStatus
  last7DaysOutboundQuantity: number
}

export type BranchLowStockDto = {
  lowStockCount: number
  outOfStockCount: number
  items: LowStockItemDto[]
}

// ── 화면용 모델 (null은 Repository에서 정리) ──
export type FieldOutboundMovement = Omit<FieldOutboundMovementDto, 'itemName' | 'unit' | 'memo'> & {
  itemName: string
  unit: string
  memo: string
}

export type BranchFieldOutbound = Omit<BranchFieldOutboundDto, 'movements'> & {
  movements: FieldOutboundMovement[]
}

export type LowStockItem = Omit<LowStockItemDto, 'itemName' | 'unit'> & {
  itemName: string
  unit: string
}

export type BranchLowStock = Omit<BranchLowStockDto, 'items'> & {
  items: LowStockItem[]
}
