import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { PendingOrderType } from '@/features/dashboard/model/dashboard.types'
import { dashboardKeys } from '@/features/dashboard/model/dashboardKeys'
import { dashboardRepository } from '@/features/dashboard/model/dashboardRepository'

// 대시보드는 들어올 때마다 새로 받는다 (발주 승인 등 다른 화면에서 바뀐 값 반영)
const DASHBOARD_STALE_TIME = 0

export function useDashboardOverview() {
  return useQuery({
    queryKey: dashboardKeys.overview(),
    queryFn: ({ signal }) => dashboardRepository.getOverview(signal),
    staleTime: DASHBOARD_STALE_TIME,
  })
}

export function usePendingOrders(type: PendingOrderType) {
  return useQuery({
    queryKey: dashboardKeys.pending(type),
    queryFn: ({ signal }) => dashboardRepository.getPendingOrders(type, signal),
    placeholderData: keepPreviousData,
    staleTime: DASHBOARD_STALE_TIME,
  })
}

export function useRecentActivity() {
  return useQuery({
    queryKey: dashboardKeys.recentActivity(),
    queryFn: ({ signal }) => dashboardRepository.getRecentActivity(signal),
    staleTime: DASHBOARD_STALE_TIME,
  })
}
