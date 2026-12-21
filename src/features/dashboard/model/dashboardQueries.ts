import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { FieldOutboundPeriod } from '@/features/dashboard/model/dashboard.constants'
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
