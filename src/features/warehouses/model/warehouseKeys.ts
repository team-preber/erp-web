import type { WarehouseListRequest } from '@/features/warehouses/model/warehouse.types'

export const warehouseKeys = {
  all: ['warehouses'] as const,
  lists: () => [...warehouseKeys.all, 'list'] as const,
  list: (request: WarehouseListRequest) => [...warehouseKeys.lists(), request] as const,
  // 권역 상세의 담당 지점 (스크롤로 이어 받기)
  branches: (hqId: number) => [...warehouseKeys.lists(), 'branches', hqId] as const,
  details: () => [...warehouseKeys.all, 'detail'] as const,
  detail: (warehouseId: number) => [...warehouseKeys.details(), warehouseId] as const,
  activeHqs: () => [...warehouseKeys.all, 'activeHqs'] as const,
  activeAll: () => [...warehouseKeys.all, 'activeAll'] as const,
  activeBranches: () => [...warehouseKeys.all, 'activeBranches'] as const,
  allWithInactive: () => [...warehouseKeys.all, 'allWithInactive'] as const,
  mine: () => [...warehouseKeys.all, 'mine'] as const,
}
