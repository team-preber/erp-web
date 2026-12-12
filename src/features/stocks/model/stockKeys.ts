import type { StockListRequest } from '@/features/stocks/model/stock.types'
import type { StockMovementListRequest } from '@/features/stocks/model/stockMovement.types'

export const stockKeys = {
  all: ['stocks'] as const,
  lists: () => [...stockKeys.all, 'list'] as const,
  list: (request: StockListRequest) => [...stockKeys.lists(), request] as const,
  overview: () => [...stockKeys.all, 'overview'] as const,
  itemDetails: () => [...stockKeys.all, 'itemDetail'] as const,
  itemDetail: (itemId: number) => [...stockKeys.itemDetails(), itemId] as const,
  currentQuantity: (itemId: number, warehouseId: number) =>
    [...stockKeys.all, 'currentQuantity', itemId, warehouseId] as const,
  movementLists: () => [...stockKeys.all, 'movements'] as const,
  movementList: (request: StockMovementListRequest) =>
    [...stockKeys.movementLists(), request] as const,
  movementDetail: (movementId: number) => [...stockKeys.all, 'movementDetail', movementId] as const,
}
