import type { FieldOutboundPeriod } from '@/features/dashboard/model/dashboard.constants'
import type { PendingOrderType } from '@/features/dashboard/model/dashboard.types'

export const dashboardKeys = {
  all: ['dashboard'] as const,
  branch: () => [...dashboardKeys.all, 'branch'] as const,
  branchFieldOutbounds: (period: FieldOutboundPeriod) =>
    [...dashboardKeys.branch(), 'fieldOutbounds', period] as const,
  branchLowStocks: () => [...dashboardKeys.branch(), 'lowStocks'] as const,
  hq: () => [...dashboardKeys.all, 'hq'] as const,
  overview: () => [...dashboardKeys.hq(), 'overview'] as const,
  pending: (type: PendingOrderType, page: number, size: number) =>
    [...dashboardKeys.hq(), 'pending', type, page, size] as const,
  recentActivity: () => [...dashboardKeys.hq(), 'recentActivity'] as const,
}
