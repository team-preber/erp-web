import {
  keepPreviousData,
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  SalesOrderApproveRequest,
  SalesOrderCancelRequest,
  SalesOrderCreateRequest,
  SalesOrderListRequest,
  SalesOrderOverviewRequest,
  SalesOrderReceiveRequest,
  SalesOrderRejectRequest,
} from '@/features/salesOrders/model/salesOrder.types'
import { salesOrderKeys } from '@/features/salesOrders/model/salesOrderKeys'
import { salesOrderRepository } from '@/features/salesOrders/model/salesOrderRepository'
import { stockKeys } from '@/features/stocks/model/stockKeys'
import { isApiError } from '@/shared/api/apiError'

// API SO-01 목록
export function useSalesOrderList(request: SalesOrderListRequest) {
  return useQuery({
    queryKey: salesOrderKeys.list(request),
    queryFn: ({ signal }) => salesOrderRepository.getList(request, signal),
    // 다른 페이지 · 조건을 받는 동안 이전 목록을 유지해 표가 깜빡이지 않게 한다
    placeholderData: keepPreviousData,
  })
}

// API SO-02 KPI 카드
export function useSalesOrderOverview(request: SalesOrderOverviewRequest) {
  return useQuery({
    queryKey: salesOrderKeys.overview(request),
    queryFn: ({ signal }) => salesOrderRepository.getOverview(request, signal),
  })
}

// API SO-03 상세. 없는 주문 · 다른 지점 주문(404)은 라우트 오류 화면(본문 404)으로 보낸다
export function useSalesOrderDetail(salesOrderId: number) {
  return useQuery({
    queryKey: salesOrderKeys.detail(salesOrderId),
    queryFn: ({ signal }) => salesOrderRepository.getDetail(salesOrderId, signal),
    throwOnError: (error) => isApiError(error) && error.status === 404,
  })
}

// 목록 · KPI 다시 받기 (등록 · 상태 변경 공통)
function invalidateLists(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: salesOrderKeys.lists() })
  void queryClient.invalidateQueries({ queryKey: salesOrderKeys.overviews() })
}

// 상태 변경 후: 응답에 lines · histories · version이 없어 상세까지 다시 받는다
function invalidateOrder(queryClient: QueryClient, salesOrderId: number) {
  void queryClient.invalidateQueries({ queryKey: salesOrderKeys.detail(salesOrderId) })
  invalidateLists(queryClient)
}

// 409(이미 바뀐 상태 · version 불일치)는 화면이 옛 상태를 보고 있는 것이므로 다시 받는다
function invalidateOnConflict(queryClient: QueryClient, error: unknown, salesOrderId: number) {
  if (isApiError(error) && error.status === 409) invalidateOrder(queryClient, salesOrderId)
}

// API SO-04 요청 등록 (지점)
export function useCreateSalesOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: SalesOrderCreateRequest) => salesOrderRepository.create(request),
    // 입력 오류는 폼에 표시한다
    meta: { skipErrorToast: true },
    onSuccess: () => invalidateLists(queryClient),
  })
}

// API SO-05 승인 = 출고 (본사). 재고 부족(409)은 승인 모달 안에 부족 라인을 보여 준다
export function useApproveSalesOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      salesOrderId,
      request,
    }: {
      salesOrderId: number
      request: SalesOrderApproveRequest
    }) => salesOrderRepository.approve(salesOrderId, request),
    meta: { skipErrorToast: true },
    // 승인 = 출고라 출고 창고 재고(조회, 이력, 가용 재고)도 다시 받는다
    onSuccess: (_result, { salesOrderId }) => {
      invalidateOrder(queryClient, salesOrderId)
      void queryClient.invalidateQueries({ queryKey: stockKeys.all })
    },
    // 409(재고 부족 포함)면 상세와 가용 재고를 다시 받아 부족 라인을 최신 값으로 보여 준다
    onError: (error, { salesOrderId }) => {
      invalidateOnConflict(queryClient, error, salesOrderId)
      if (isApiError(error) && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: stockKeys.all })
      }
    },
  })
}

// API SO-06 반려 (본사)
export function useRejectSalesOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      salesOrderId,
      request,
    }: {
      salesOrderId: number
      request: SalesOrderRejectRequest
    }) => salesOrderRepository.reject(salesOrderId, request),
    meta: { skipErrorToast: true },
    onSuccess: (_result, { salesOrderId }) => invalidateOrder(queryClient, salesOrderId),
    onError: (error, { salesOrderId }) => invalidateOnConflict(queryClient, error, salesOrderId),
  })
}

// API SO-07 취소 (본사 · 점장 · 본인 요청 직원)
export function useCancelSalesOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      salesOrderId,
      request,
    }: {
      salesOrderId: number
      request: SalesOrderCancelRequest
    }) => salesOrderRepository.cancel(salesOrderId, request),
    meta: { skipErrorToast: true },
    onSuccess: (_result, { salesOrderId }) => invalidateOrder(queryClient, salesOrderId),
    onError: (error, { salesOrderId }) => invalidateOnConflict(queryClient, error, salesOrderId),
  })
}

// API SO-08 도착 확인 (지점)
export function useReceiveSalesOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      salesOrderId,
      request,
    }: {
      salesOrderId: number
      request: SalesOrderReceiveRequest
    }) => salesOrderRepository.receive(salesOrderId, request),
    meta: { skipErrorToast: true },
    // 도착 확인 = 지점 입고라 재고도 다시 받는다
    onSuccess: (_result, { salesOrderId }) => {
      invalidateOrder(queryClient, salesOrderId)
      void queryClient.invalidateQueries({ queryKey: stockKeys.all })
    },
    onError: (error, { salesOrderId }) => invalidateOnConflict(queryClient, error, salesOrderId),
  })
}
