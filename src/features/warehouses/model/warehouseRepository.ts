import type { AxiosResponse } from 'axios'
import {
  WAREHOUSE_DEFAULT_SORT,
  WAREHOUSE_FILTER_OPTION_PAGE_SIZE,
  WAREHOUSE_HQ_OPTION_PAGE_SIZE,
  WAREHOUSE_TYPE,
} from '@/features/warehouses/model/warehouse.constants'
import type {
  ChangeWarehouseStatusRequest,
  Warehouse,
  WarehouseDetail,
  WarehouseDetailDto,
  WarehouseListRequest,
  WarehousePage,
  WarehouseSummaryDto,
  WarehouseCreateRequest,
  WarehouseUpdateRequest,
} from '@/features/warehouses/model/warehouse.types'
import { client } from '@/shared/api/client'
import type { ApiResponse, PageResponse } from '@/shared/api/types'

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

function toWarehouseDetail(dto: WarehouseDetailDto): WarehouseDetail {
  return {
    ...toWarehouse(dto),
    supplyWarehouseCode: dto.supplyWarehouseCode ?? '',
    branchCount: dto.branchCount ?? null,
  }
}

// 창고 목록. HQ와 BRANCH가 같은 행 구조로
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

// 창고 상세. 비활성 창고도 조회된다
async function getOne(warehouseId: number, signal?: AbortSignal): Promise<WarehouseDetail> {
  const response = await client.get<ApiResponse<WarehouseDetailDto>>(`/warehouses/${warehouseId}`, {
    signal,
  })
  return toWarehouseDetail(unwrap(response))
}

// 소속 권역 선택지: 활성 권역을 hasNext가 false가 될 때까지 이어서 받는다
async function getAllActiveHqs(signal?: AbortSignal): Promise<Warehouse[]> {
  const hqs: Warehouse[] = []
  let page = 0
  let hasNext = true
  while (hasNext) {
    const result = await getList(
      {
        type: WAREHOUSE_TYPE.HQ,
        active: true,
        sort: WAREHOUSE_DEFAULT_SORT,
        page,
        size: WAREHOUSE_HQ_OPTION_PAGE_SIZE,
      },
      signal,
    )
    hqs.push(...result.warehouses)
    hasNext = result.hasNext
    page += 1
  }
  return hqs
}

// 재고 화면 창고 필터 선택지 (활성 창고 전체)
async function getAllActive(signal?: AbortSignal): Promise<Warehouse[]> {
  return getAllPages({ active: true }, signal)
}

// 재고 이력 창고 필터 선택지 (비활성 창고까지 전체)
async function getAll(signal?: AbortSignal): Promise<Warehouse[]> {
  return getAllPages({}, signal)
}

// 사용자 소속 지점 선택지 (활성 지점 창고 전체), users가 공개 훅으로 쓴다
async function getAllActiveBranches(signal?: AbortSignal): Promise<Warehouse[]> {
  return getAllPages({ type: WAREHOUSE_TYPE.BRANCH, active: true }, signal)
}

// 유형 · 활성 여부 조건으로 50건씩 끝까지
async function getAllPages(
  filter: Pick<WarehouseListRequest, 'type' | 'active'>,
  signal?: AbortSignal,
): Promise<Warehouse[]> {
  const warehouses: Warehouse[] = []
  let page = 0
  let hasNext = true
  while (hasNext) {
    const result = await getList(
      {
        ...filter,
        sort: WAREHOUSE_DEFAULT_SORT,
        page,
        size: WAREHOUSE_FILTER_OPTION_PAGE_SIZE,
      },
      signal,
    )
    warehouses.push(...result.warehouses)
    hasNext = result.hasNext
    page += 1
  }
  return warehouses
}

// WH-06 내 소속 창고 (지점 역할). 응답은 목록과 같은 요약 DTO
async function getMine(signal?: AbortSignal): Promise<Warehouse> {
  const response = await client.get<ApiResponse<WarehouseSummaryDto>>('/warehouses/me', {
    signal,
  })
  return toWarehouse(unwrap(response))
}

// 창고 등록. 응답은 요약 DTO, 창고코드는 서버가 만든다
async function create(request: WarehouseCreateRequest): Promise<Warehouse> {
  const response = await client.post<ApiResponse<WarehouseSummaryDto>>('/warehouses', request)
  return toWarehouse(unwrap(response))
}

// 창고 수정
async function update(warehouseId: number, request: WarehouseUpdateRequest): Promise<Warehouse> {
  const response = await client.put<ApiResponse<WarehouseSummaryDto>>(
    `/warehouses/${warehouseId}`,
    request,
  )
  return toWarehouse(unwrap(response))
}

// 활성 상태 변경. 같은 상태로 다시 보내도 200
async function changeStatus(
  warehouseId: number,
  request: ChangeWarehouseStatusRequest,
): Promise<Warehouse> {
  const response = await client.patch<ApiResponse<WarehouseSummaryDto>>(
    `/warehouses/${warehouseId}/status`,
    request,
  )
  return toWarehouse(unwrap(response))
}

export const warehouseRepository = {
  getList,
  getOne,
  getAllActiveHqs,
  getAllActive,
  getAll,
  getAllActiveBranches,
  getMine,
  create,
  update,
  changeStatus,
}
