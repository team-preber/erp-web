import type { AxiosResponse } from 'axios'
import type {
  Warehouse,
  WarehouseListRequest,
  WarehousePage,
  WarehouseSummaryDto,
} from '@/features/warehouses/model/warehouse.types'
import { client } from '@/shared/api/client'
import type { ApiResponse, PageResponse } from '@/shared/api/types'

// TODO(윤서): 성공 응답 래퍼({ status, data })를 client에서 공통으로 벗기기로 정하면 이 함수를 지운다
function unwrap<T>(response: AxiosResponse<ApiResponse<T>>): T {
  return response.data.data
}

function toWarehouse(dto: WarehouseSummaryDto): Warehouse {
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    type: dto.type,
    supplyWarehouseId: dto.supplyWarehouseId,
    supplyWarehouseName: dto.supplyWarehouseName ?? '',
    address: dto.address ?? '',
    isActive: dto.active,
  }
}

// 창고 목록. HQ와 BRANCH가 같은 행 구조로 온다
async function getList(
  request: WarehouseListRequest,
  signal?: AbortSignal,
): Promise<WarehousePage> {
  const response = await client.get<ApiResponse<PageResponse<WarehouseSummaryDto>>>('/warehouses', {
    params: request,
    signal,
  })
  const data = unwrap(response)
  return {
    warehouses: data.content.map(toWarehouse),
    page: data.page,
    totalElements: data.totalElements,
    totalPages: data.totalPages,
    hasNext: data.hasNext,
  }
}

export const warehouseRepository = {
  getList,
}
