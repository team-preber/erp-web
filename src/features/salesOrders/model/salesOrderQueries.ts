import {
  keepPreviousData,
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  isSalesOrderProcessing,
  SALES_ORDER_STATUS,
  type SalesOrderStatus,
} from '@/features/salesOrders/model/salesOrder.constants'
import type {
  SalesOrderApproveRequest,
  SalesOrderCancelRequest,
  SalesOrderCreateRequest,
  SalesOrderDetail,
  SalesOrderListRequest,
  SalesOrderOverviewRequest,
  SalesOrderReceiveRequest,
  SalesOrderRejectRequest,
  SalesOrderSummary,
} from '@/features/salesOrders/model/salesOrder.types'
import { salesOrderKeys } from '@/features/salesOrders/model/salesOrderKeys'
import { salesOrderRepository } from '@/features/salesOrders/model/salesOrderRepository'
import { stockKeys } from '@/features/stocks/model/stockKeys'
import { isApiError } from '@/shared/api/apiError'
import { PROCESSING_REFETCH_MS, useProcessingSettled } from '@/shared/hooks/useProcessingSettled'

// API SO-01 목록
export function useSalesOrderList(request: SalesOrderListRequest) {
  return useQuery({
    queryKey: salesOrderKeys.list(request),
    queryFn: ({ signal }) => salesOrderRepository.getList(request, signal),
    // 다른 페이지 · 조건을 받는 동안 이전 목록을 유지해 표가 깜빡이지 않게 한다
    placeholderData: keepPreviousData,
    // 처리 중인 행이 있으면 끝날 때까지 다시 받는다 (KPI는 처리 중을 이전 상태로 세므로 그대로)
    refetchInterval: (query) =>
      query.state.data?.orders.some((order) => isSalesOrderProcessing(order.status))
        ? PROCESSING_REFETCH_MS
        : false,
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
// 승인, 도착 처리 중이면 서버가 끝낼 때까지 2초마다 다시 받는다
export function useSalesOrderDetail(salesOrderId: number) {
  return useQuery({
    queryKey: salesOrderKeys.detail(salesOrderId),
    queryFn: ({ signal }) => salesOrderRepository.getDetail(salesOrderId, signal),
    throwOnError: (error) => isApiError(error) && error.status === 404,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status && isSalesOrderProcessing(status) ? PROCESSING_REFETCH_MS : false
    },
  })
}

// 처리 중이던 상세가 끝나면 목록, KPI, 재고를 다시 받고 결과를 알린다
// 성공 = 다음 상태(승인, 수령), 실패 = 이전 상태로 되돌아감 (실패 사유는 내려오지 않는다)
export function useSalesOrderProcessingSettled(
  order: SalesOrderDetail | undefined,
  onSettled: (order: SalesOrderDetail, from: SalesOrderStatus, isSucceeded: boolean) => void,
) {
  const queryClient = useQueryClient()
  useProcessingSettled<SalesOrderStatus>({
    key: order?.id,
    status: order?.status,
    isProcessing: isSalesOrderProcessing,
    onSettled: (from, to) => {
      invalidateLists(queryClient)
      void queryClient.invalidateQueries({ queryKey: stockKeys.all })
      const succeeded =
        from === SALES_ORDER_STATUS.APPROVING
          ? SALES_ORDER_STATUS.APPROVED
          : SALES_ORDER_STATUS.RECEIVED
      if (order) onSettled(order, from, to === succeeded)
    },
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

// 상태 변경 응답 처리. 응답 코드(202, 200)가 아니라 상태로 판단한다
// 처리 중(202)이면 상세를 처리 중으로 바꿔 버튼을 숨기고 자동 갱신을 시작한다. 재고는 끝난 뒤에 받는다
// 바로 끝났으면(200) 상세, 목록, 재고를 다시 받는다
function applyStatusChange(
  queryClient: QueryClient,
  salesOrderId: number,
  result: SalesOrderSummary,
) {
  if (isSalesOrderProcessing(result.status)) {
    queryClient.setQueryData<SalesOrderDetail>(
      salesOrderKeys.detail(salesOrderId),
      (old) => old && { ...old, status: result.status, actions: result.actions },
    )
    invalidateOrder(queryClient, salesOrderId)
    return
  }
  invalidateOrder(queryClient, salesOrderId)
  void queryClient.invalidateQueries({ queryKey: stockKeys.all })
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

// API SO-05 승인 = 출고 (본사). 비동기면 202 승인 처리 중, 재고 부족은 요청으로 되돌아간 상태로 알 수 있다
// 동기 서버의 재고 부족(409)은 승인 모달 안에 부족 라인을 보여 준다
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
    // 승인 = 출고라 끝나면 출고 창고 재고(조회, 이력, 가용 재고)도 다시 받는다
    onSuccess: (result, { salesOrderId }) => applyStatusChange(queryClient, salesOrderId, result),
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
    // 도착 확인 = 지점 입고라 끝나면 재고도 다시 받는다. 비동기면 202 도착 처리 중
    onSuccess: (result, { salesOrderId }) => applyStatusChange(queryClient, salesOrderId, result),
    onError: (error, { salesOrderId }) => invalidateOnConflict(queryClient, error, salesOrderId),
  })
}
