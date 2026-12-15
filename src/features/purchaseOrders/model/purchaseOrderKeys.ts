import type {
  PurchaseOrderItemOptionsRequest,
  PurchaseOrderListRequest,
  PurchaseOrderOverviewRequest,
} from '@/features/purchaseOrders/model/purchaseOrder.types'

export const purchaseOrderKeys = {
  all: ['purchaseOrders'] as const,
  lists: () => [...purchaseOrderKeys.all, 'list'] as const,
  list: (request: PurchaseOrderListRequest) => [...purchaseOrderKeys.lists(), request] as const,
  overviews: () => [...purchaseOrderKeys.all, 'overview'] as const,
  overview: (request: PurchaseOrderOverviewRequest) =>
    [...purchaseOrderKeys.overviews(), request] as const,
  itemOptions: (request: Omit<PurchaseOrderItemOptionsRequest, 'page'>) =>
    [...purchaseOrderKeys.all, 'itemOptions', request] as const,
  detail: (purchaseOrderId: number) =>
    [...purchaseOrderKeys.all, 'detail', purchaseOrderId] as const,
}
