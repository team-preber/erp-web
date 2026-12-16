import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  PurchaseOrderCancelRequest,
  PurchaseOrderCreateRequest,
  PurchaseOrderItemOptionsRequest,
  PurchaseOrderListRequest,
  PurchaseOrderOverviewRequest,
  PurchaseOrderReceiveRequest,
} from '@/features/purchaseOrders/model/purchaseOrder.types'
import { purchaseOrderKeys } from '@/features/purchaseOrders/model/purchaseOrderKeys'
import { purchaseOrderRepository } from '@/features/purchaseOrders/model/purchaseOrderRepository'
import { stockKeys } from '@/features/stocks/model/stockKeys'
import { vendorKeys } from '@/features/vendors/model/vendorKeys'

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

// 구매 주문 상세
export function usePurchaseOrderDetail(purchaseOrderId: number) {
  return useQuery({
    queryKey: purchaseOrderKeys.detail(purchaseOrderId),
    queryFn: ({ signal }) => purchaseOrderRepository.getDetail(purchaseOrderId, signal),
  })
}

// 확정 -> 목록,KPI까지 다시 받은 뒤 다시 목록 화면으로 넘어간다
// 공급사 최근 거래, 거래 요약도 바뀐다
export function useConfirmPurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (purchaseOrderId: number) => purchaseOrderRepository.confirm(purchaseOrderId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all, refetchType: 'all' }),
        queryClient.invalidateQueries({ queryKey: vendorKeys.all }),
      ]),
    meta: { skipErrorToast: true },
  })
}

// 입고처리 -> 구매 주문과 재고(조회,이력) 캐시를 다시 받는다
export function useReceivePurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      purchaseOrderId,
      request,
    }: {
      purchaseOrderId: number
      request: PurchaseOrderReceiveRequest
    }) => purchaseOrderRepository.receive(purchaseOrderId, request),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all }),
        queryClient.invalidateQueries({ queryKey: stockKeys.all }),
        queryClient.invalidateQueries({ queryKey: vendorKeys.all }),
      ]),
    meta: { skipErrorToast: true },
  })
}

// 취소 -> 목록,KPI,상세를 다시 받는다
export function useCancelPurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      purchaseOrderId,
      request,
    }: {
      purchaseOrderId: number
      request: PurchaseOrderCancelRequest
    }) => purchaseOrderRepository.cancel(purchaseOrderId, request),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all }),
        queryClient.invalidateQueries({ queryKey: vendorKeys.all }),
      ]),
    meta: { skipErrorToast: true },
  })
}

// 부품 선택 모달 목록. 20건씩 스크롤로 이어서
export function usePurchaseOrderItemOptions(
  request: Omit<PurchaseOrderItemOptionsRequest, 'page'>,
) {
  return useInfiniteQuery({
    queryKey: purchaseOrderKeys.itemOptions(request),
    queryFn: ({ pageParam, signal }) =>
      purchaseOrderRepository.getItemOptions({ ...request, page: pageParam }, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}

// 등록 -> 목록,KPI를 다시 받는다
export function useCreatePurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: PurchaseOrderCreateRequest) => purchaseOrderRepository.create(request),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all, refetchType: 'all' }),
        queryClient.invalidateQueries({ queryKey: vendorKeys.all }),
      ]),
    meta: { skipErrorToast: true },
  })
}
