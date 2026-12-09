import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { WarehouseListRequest } from '@/features/warehouses/model/warehouse.types'
import { warehouseKeys } from '@/features/warehouses/model/warehouseKeys'
import { warehouseRepository } from '@/features/warehouses/model/warehouseRepository'

// 창고 목록. 페이지 번호로 이동한다
export function useWarehouseList(request: WarehouseListRequest) {
  return useQuery({
    queryKey: warehouseKeys.list(request),
    queryFn: ({ signal }) => warehouseRepository.getList(request, signal),
    // 조건을 바꿔 다시 조회하는 동안 이전 목록을 유지해 표가 깜빡이지 않게 한다
    placeholderData: keepPreviousData,
  })
}
