import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  isPurchaseOrderProcessing,
  PURCHASE_ORDER_STATUS,
  type PurchaseOrderStatus,
} from '@/features/purchaseOrders/model/purchaseOrder.constants'
import type {
  PurchaseOrderDetail,
  PurchaseOrderCancelRequest,
  PurchaseOrderCreateRequest,
  PurchaseOrderListRequest,
  PurchaseOrderOverviewRequest,
  PurchaseOrderReceiveRequest,
} from '@/features/purchaseOrders/model/purchaseOrder.types'
import { purchaseOrderKeys } from '@/features/purchaseOrders/model/purchaseOrderKeys'
import { purchaseOrderRepository } from '@/features/purchaseOrders/model/purchaseOrderRepository'
import { stockKeys } from '@/features/stocks/model/stockKeys'
import { vendorKeys } from '@/features/vendors/model/vendorKeys'
import { PROCESSING_REFETCH_MS, useProcessingSettled } from '@/shared/hooks/useProcessingSettled'

// 구매 주문 목록
export function usePurchaseOrderList(request: PurchaseOrderListRequest, isEnabled: boolean) {
  return useQuery({
    queryKey: purchaseOrderKeys.list(request),
    queryFn: ({ signal }) => purchaseOrderRepository.getList(request, signal),
    placeholderData: keepPreviousData,
    enabled: isEnabled,
    // 입고 처리 중인 행이 있으면 끝날 때까지 다시 받는다
    refetchInterval: (query) =>
      query.state.data?.orders.some((order) => isPurchaseOrderProcessing(order.status))
        ? PROCESSING_REFETCH_MS
        : false,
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

// 구매 주문 상세. 입고 처리 중이면 서버가 끝낼 때까지 2초마다 다시 받는다
export function usePurchaseOrderDetail(purchaseOrderId: number) {
  return useQuery({
    queryKey: purchaseOrderKeys.detail(purchaseOrderId),
    queryFn: ({ signal }) => purchaseOrderRepository.getDetail(purchaseOrderId, signal),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status && isPurchaseOrderProcessing(status) ? PROCESSING_REFETCH_MS : false
    },
  })
}

// 입고 처리 중이던 상세가 끝나면(입고 완료 또는 거절) 목록, KPI, 재고, 공급사를 다시 받고 결과를 알린다
export function usePurchaseOrderReceiptSettled(
  order: PurchaseOrderDetail | undefined,
  onSettled: (order: PurchaseOrderDetail, isReceived: boolean) => void,
) {
  const queryClient = useQueryClient()
  useProcessingSettled<PurchaseOrderStatus>({
    key: order?.id,
    status: order?.status,
    isProcessing: isPurchaseOrderProcessing,
    onSettled: (_from, to) => {
      void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.overviews() })
      void queryClient.invalidateQueries({ queryKey: stockKeys.all })
      void queryClient.invalidateQueries({ queryKey: vendorKeys.all })
      if (order) onSettled(order, to === PURCHASE_ORDER_STATUS.RECEIVED)
    },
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

// 입고처리. 서버가 바로 끝내면(200 RECEIVED) 구매 주문, 재고, 공급사를 다시 받는다
// 비동기 접수(202 RECEIVING)면 상세를 처리 중으로 바꿔 자동 갱신을 시작하고, 재고는 끝난 뒤에 받는다
// 202 응답의 창고명, 현재고는 비어 있어 화면에 쓰지 않고 상세를 다시 받는다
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
    onSuccess: (result, { purchaseOrderId }) => {
      if (isPurchaseOrderProcessing(result.status)) {
        queryClient.setQueryData<PurchaseOrderDetail>(
          purchaseOrderKeys.detail(purchaseOrderId),
          (old) => old && { ...old, status: result.status },
        )
        return Promise.all([
          queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all }),
          queryClient.invalidateQueries({ queryKey: vendorKeys.all }),
        ])
      }
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all }),
        queryClient.invalidateQueries({ queryKey: stockKeys.all }),
        queryClient.invalidateQueries({ queryKey: vendorKeys.all }),
      ])
    },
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
