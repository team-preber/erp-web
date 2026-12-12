import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { StockMovementListRequest } from '@/features/stocks/model/stockMovement.types'
import { stockMovementRepository } from '@/features/stocks/model/stockMovementRepository'
import { stockKeys } from '@/features/stocks/model/stockKeys'

// 재고 이력 목록
export function useStockMovementList(request: StockMovementListRequest, isEnabled: boolean) {
  return useQuery({
    queryKey: stockKeys.movementList(request),
    queryFn: ({ signal }) => stockMovementRepository.getList(request, signal),
    placeholderData: keepPreviousData,
    enabled: isEnabled,
  })
}

// 재고 이동 상세 모달
export function useStockMovementDetail(movementId: number) {
  return useQuery({
    queryKey: stockKeys.movementDetail(movementId),
    queryFn: ({ signal }) => stockMovementRepository.getOne(movementId, signal),
  })
}
