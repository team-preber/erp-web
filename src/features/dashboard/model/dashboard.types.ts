import type { SalesOrderStatus } from '@/features/salesOrders/model/salesOrder.constants'

// 처리 대기 목록 종류 (승인 대기, 장기 대기 주문)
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
