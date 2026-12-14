import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type {
  PurchaseOrderListRequest,
  PurchaseOrderOverviewRequest,
} from '@/features/purchaseOrders/model/purchaseOrder.types'
import { purchaseOrderKeys } from '@/features/purchaseOrders/model/purchaseOrderKeys'
import { purchaseOrderRepository } from '@/features/purchaseOrders/model/purchaseOrderRepository'

// 구매 주문 목록
export function usePurchaseOrderList(request: PurchaseOrderListRequest, isEnabled: boolean) {
  return useQuery({
    queryKey: purchaseOrderKeys.list(request),
    queryFn: ({ signal }) => purchaseOrderRepository.getList(request, signal),
    placeholderData: keepPreviousData,
    enabled: isEnabled,
  })
}

// KPI 카드
export function usePurchaseOrderOverview(
  request: PurchaseOrderOverviewRequest,
  isEnabled: boolean,
) {
  return useQuery({
    queryKey: purchaseOrderKeys.overview(request),
    queryFn: ({ signal }) => purchaseOrderRepository.getOverview(request, signal),
    placeholderData: keepPreviousData,
    enabled: isEnabled,
  })
}
