import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { FieldOutboundPeriod } from '@/features/dashboard/model/dashboard.constants'
import type { PendingOrderType } from '@/features/dashboard/model/dashboard.types'
import { dashboardKeys } from '@/features/dashboard/model/dashboardKeys'
import { dashboardRepository } from '@/features/dashboard/model/dashboardRepository'

// API DA-04. 탭(오늘 ↔ 최근 7일)을 바꾸는 동안 이전 표를 유지해 깜빡이지 않게
export function useBranchFieldOutbounds(period: FieldOutboundPeriod) {
  return useQuery({
    queryKey: dashboardKeys.branchFieldOutbounds(period),
    queryFn: ({ signal }) => dashboardRepository.getBranchFieldOutbounds(period, signal),
    placeholderData: keepPreviousData,
  })
}

// API DA-05
export function useBranchLowStocks() {
  return useQuery({
    queryKey: dashboardKeys.branchLowStocks(),
    queryFn: ({ signal }) => dashboardRepository.getBranchLowStocks(signal),
  })
}

// ── 본사 대시보드 ──

// 대시보드는 들어올 때마다 새로 받는다 (발주 승인 등 다른 화면에서 바뀐 값 반영)
const DASHBOARD_STALE_TIME = 0

export function useDashboardOverview() {
  return useQuery({
    queryKey: dashboardKeys.overview(),
    queryFn: ({ signal }) => dashboardRepository.getOverview(signal),
    staleTime: DASHBOARD_STALE_TIME,
  })
}

export function usePendingOrders(type: PendingOrderType, page: number, size: number) {
  return useQuery({
    queryKey: dashboardKeys.pending(type, page, size),
    queryFn: ({ signal }) => dashboardRepository.getPendingOrders(type, page, size, signal),
    staleTime: DASHBOARD_STALE_TIME,
    placeholderData: keepPreviousData,
  })
}

export function useRecentActivity() {
  return useQuery({
    queryKey: dashboardKeys.recentActivity(),
    queryFn: ({ signal }) => dashboardRepository.getRecentActivity(signal),
    staleTime: DASHBOARD_STALE_TIME,
  })
}
