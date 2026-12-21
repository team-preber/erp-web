import type { ItemListRequest, PartOptionsRequest } from '@/features/items/model/item.types'

export const itemKeys = {
  all: ['items'] as const,
  lists: () => [...itemKeys.all, 'list'] as const,
  list: (request: ItemListRequest) => [...itemKeys.lists(), request] as const,
  details: () => [...itemKeys.all, 'detail'] as const,
  detail: (itemId: number) => [...itemKeys.details(), itemId] as const,
  categories: (parentCategoryId: number | null) =>
    [...itemKeys.all, 'categories', parentCategoryId] as const,
  partOptions: (request: Omit<PartOptionsRequest, 'page'>) =>
    [...itemKeys.all, 'partOptions', request] as const,
  partBySku: (warehouseId: number, sku: string) =>
    [...itemKeys.all, 'partBySku', warehouseId, sku] as const,
}
