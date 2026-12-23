import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { StockAdjustmentRequest, StockListRequest } from '@/features/stocks/model/stock.types'
import { stockKeys } from '@/features/stocks/model/stockKeys'
import { stockRepository } from '@/features/stocks/model/stockRepository'
import { isApiError } from '@/shared/api/apiError'

// 재고 목록. 페이지 번호로 이동
export function useStockList(request: StockListRequest) {
  return useQuery({
    queryKey: stockKeys.list(request),
    queryFn: ({ signal }) => stockRepository.getList(request, signal),
    // 조건을 바꿔 다시 조회하는 동안 이전 목록을 유지해 표가 깜빡이지 않게
    placeholderData: keepPreviousData,
  })
}

// 상단 KPI 카드
export function useStockOverview() {
  return useQuery({
    queryKey: stockKeys.overview(),
    queryFn: ({ signal }) => stockRepository.getOverview(signal),
  })
}

// 오른쪽 상세 패널
export function useItemStockDetail(itemId: number | null) {
  return useQuery({
    queryKey: stockKeys.itemDetail(itemId ?? 0),
    queryFn: ({ signal }) => stockRepository.getItemDetail(itemId ?? 0, signal),
    enabled: itemId !== null,
  })
}

// 조정 모달의 현재고. 모달을 열 때마다 새로 받는다
export function useCurrentStock(itemId: number, warehouseId: number) {
  return useQuery({
    queryKey: stockKeys.currentQuantity(itemId, warehouseId),
    queryFn: ({ signal }) => stockRepository.getCurrentQuantity(itemId, warehouseId, signal),
    staleTime: 0,
    gcTime: 0,
  })
}

// 한 창고의 여러 부품 현재고 (발주 요청 승인 화면의 가용 재고). 부품마다 한 번씩 부른다
// 묶어 받는 API가 생기면 여기만 바꾸면 된다
export function useCurrentStocks(
  itemIds: readonly number[],
  warehouseId: number,
  isEnabled: boolean,
) {
  return useQueries({
    queries: itemIds.map((itemId) => ({
      queryKey: stockKeys.currentQuantity(itemId, warehouseId),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        stockRepository.getCurrentQuantity(itemId, warehouseId, signal),
      enabled: isEnabled && warehouseId > 0,
      staleTime: 0,
    })),
  })
}

// 재고 조정 -> 목록,KPI,상세 패널을 다시 받는다. 오류는 모달에서 직접 보여 준다
// 버전 충돌(409)도 다른 사람이 바꾼 재고를 보여 주도록 모달의 현재고와 목록,이력을 다시 받는다
export function useAdjustStock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      request,
      idempotencyKey,
    }: {
      request: StockAdjustmentRequest
      idempotencyKey: string
    }) => stockRepository.adjust(request, idempotencyKey),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: stockKeys.all }),
    onError: (error) => {
      if (isApiError(error) && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: stockKeys.all })
      }
    },
    meta: { skipErrorToast: true },
  })
}
