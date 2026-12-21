import type {
  FieldOutboundPeriod,
  FieldOutboundReason,
  LowStockStatus,
} from '@/features/dashboard/model/dashboard.constants'
import type { SalesOrderStatus } from '@/features/salesOrders/model/salesOrder.constants'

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

// ── 본사 대시보드 ──

// 처리 대기 목록 종류 (승인 대기, 도착 지연)
export type PendingOrderType = 'REQUESTED' | 'OVERDUE'

// 본사 대시보드 KPI. 그 서비스 조회에 실패한 값은 null
export type DashboardOverviewDto = {
  totalSkuCount: number | null
  lowStockCount: number | null
  outOfStockCount: number | null
  recentAdjustmentCount: number | null
  poDraftCount: number | null
  poConfirmedCount: number | null
  poOverdueCount: number | null
  soRequestedCount: number | null
  soApprovedCount: number | null
  soOverdueCount: number | null
}

export type DashboardOverview = DashboardOverviewDto

export type PendingOrderDto = {
  id: number
  orderNumber: string
  branchName: string
  status: SalesOrderStatus
  requestedAt: string
  desiredArrivalDate: string
}

export type PendingOrder = PendingOrderDto

export type DailyActivityDto = {
  date: string
  inboundCount: number
  outboundCount: number
}

export type RecentActivityDto = {
  days: DailyActivityDto[]
  totals: { inboundCount: number; outboundCount: number }
}

export type DailyActivity = DailyActivityDto

export type RecentActivity = {
  days: DailyActivity[]
  inboundTotal: number
  outboundTotal: number
}
