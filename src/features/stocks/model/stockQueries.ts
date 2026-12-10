import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { StockListRequest } from '@/features/stocks/model/stock.types'
import { stockKeys } from '@/features/stocks/model/stockKeys'
import { stockRepository } from '@/features/stocks/model/stockRepository'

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
