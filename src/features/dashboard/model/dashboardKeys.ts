import type { FieldOutboundPeriod } from '@/features/dashboard/model/dashboard.constants'

export const dashboardKeys = {
  all: ['dashboard'] as const,
  branch: () => [...dashboardKeys.all, 'branch'] as const,
  branchFieldOutbounds: (period: FieldOutboundPeriod) =>
    [...dashboardKeys.branch(), 'fieldOutbounds', period] as const,
  branchLowStocks: () => [...dashboardKeys.branch(), 'lowStocks'] as const,
}
