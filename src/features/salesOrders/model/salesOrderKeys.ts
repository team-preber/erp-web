import type {
  SalesOrderListRequest,
  SalesOrderOverviewRequest,
} from '@/features/salesOrders/model/salesOrder.types'

export const salesOrderKeys = {
  all: ['salesOrders'] as const,
  lists: () => [...salesOrderKeys.all, 'list'] as const,
  list: (request: SalesOrderListRequest) => [...salesOrderKeys.lists(), request] as const,
  overviews: () => [...salesOrderKeys.all, 'overview'] as const,
  overview: (request: SalesOrderOverviewRequest) =>
    [...salesOrderKeys.overviews(), request] as const,
  details: () => [...salesOrderKeys.all, 'detail'] as const,
  detail: (salesOrderId: number) => [...salesOrderKeys.details(), salesOrderId] as const,
}
