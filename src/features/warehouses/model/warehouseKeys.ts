import type { WarehouseListRequest } from '@/features/warehouses/model/warehouse.types'

export const warehouseKeys = {
  all: ['warehouses'] as const,
  lists: () => [...warehouseKeys.all, 'list'] as const,
  list: (request: WarehouseListRequest) => [...warehouseKeys.lists(), request] as const,
}
