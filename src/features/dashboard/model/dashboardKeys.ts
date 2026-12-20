import type { PendingOrderType } from '@/features/dashboard/model/dashboard.types'

export const dashboardKeys = {
  all: ['dashboard'] as const,
  overview: () => [...dashboardKeys.all, 'overview'] as const,
  pending: (type: PendingOrderType) => [...dashboardKeys.all, 'pending', type] as const,
  recentActivity: () => [...dashboardKeys.all, 'recentActivity'] as const,
}
