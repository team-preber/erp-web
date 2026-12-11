import type { StockListRequest } from '@/features/stocks/model/stock.types'

export const stockKeys = {
  all: ['stocks'] as const,
  lists: () => [...stockKeys.all, 'list'] as const,
  list: (request: StockListRequest) => [...stockKeys.lists(), request] as const,
  overview: () => [...stockKeys.all, 'overview'] as const,
  itemDetails: () => [...stockKeys.all, 'itemDetail'] as const,
  itemDetail: (itemId: number) => [...stockKeys.itemDetails(), itemId] as const,
  currentQuantity: (itemId: number, warehouseId: number) =>
    [...stockKeys.all, 'currentQuantity', itemId, warehouseId] as const,
}
