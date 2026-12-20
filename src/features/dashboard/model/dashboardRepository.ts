import type {
  DashboardOverview,
  DashboardOverviewDto,
  PendingOrder,
  PendingOrderDto,
  PendingOrderType,
  RecentActivity,
  RecentActivityDto,
} from '@/features/dashboard/model/dashboard.types'
import { client } from '@/shared/api/client'
import type { ApiResponse } from '@/shared/api/types'
import { unwrap } from '@/shared/api/unwrap'

// KPI. 일부 서비스가 실패하면 그 값만 null로 온다
async function getOverview(signal?: AbortSignal): Promise<DashboardOverview> {
  const response = await client.get<ApiResponse<DashboardOverviewDto>>('/dashboard/overview', {
    signal,
  })
  return unwrap(response)
}

// 처리 대기 발주 (최대 5건, 오래 기다린 순)
async function getPendingOrders(
  type: PendingOrderType,
  signal?: AbortSignal,
): Promise<PendingOrder[]> {
  const response = await client.get<ApiResponse<PendingOrderDto[]>>('/sales-orders/pending', {
    params: { type },
    signal,
  })
  return unwrap(response)
}

// 최근 7일 입출고 주문 건수
async function getRecentActivity(signal?: AbortSignal): Promise<RecentActivity> {
  const response = await client.get<ApiResponse<RecentActivityDto>>(
    '/dashboard/charts/recent-activity',
    { signal },
  )
  const data = unwrap(response)
  return {
    days: data.days,
    inboundTotal: data.totals.inboundCount,
    outboundTotal: data.totals.outboundCount,
  }
}

export const dashboardRepository = {
  getOverview,
  getPendingOrders,
  getRecentActivity,
}
