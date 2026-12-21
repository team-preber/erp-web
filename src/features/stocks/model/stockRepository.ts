import type {
  CurrentStock,
  CurrentStockDto,
  ItemStockDetail,
  ItemStockDetailDto,
  Stock,
  StockListRequest,
  StockOverview,
  StockOverviewDto,
  StockAdjustmentRequest,
  StockPage,
  StockSummaryDto,
} from '@/features/stocks/model/stock.types'
import { WAREHOUSE_TYPE } from '@/features/warehouses/model/warehouse.constants'
import { client } from '@/shared/api/client'
import type { ApiResponse, PageResponse } from '@/shared/api/types'
import { unwrap } from '@/shared/api/unwrap'

function toStock(dto: StockSummaryDto): Stock {
  return {
    id: dto.id,
    itemId: dto.itemId,
    itemSku: dto.itemSku,
    itemName: dto.itemName,
    warehouseId: dto.warehouseId,
    warehouseName: dto.warehouseName,
    currentQuantity: dto.currentQuantity,
    safetyQuantity: dto.safetyQuantity,
    status: dto.status,
    lastAdjustedAt: dto.lastAdjustedAt,
  }
}

function toItemStockDetail(dto: ItemStockDetailDto): ItemStockDetail {
  return {
    itemId: dto.itemId,
    itemSku: dto.itemSku,
    itemName: dto.itemName,
    isItemActive: dto.itemActive,
    categoryPath: dto.categoryPath,
    totalCurrentQuantity: dto.totalCurrentQuantity,
    totalSafetyQuantity: dto.totalSafetyQuantity,
    warehouses: dto.warehouses.map((warehouse) => ({
      id: warehouse.id,
      warehouseId: warehouse.warehouseId,
      warehouseName: warehouse.warehouseName,
      isHq: warehouse.warehouseType === WAREHOUSE_TYPE.HQ,
      currentQuantity: warehouse.currentQuantity,
      safetyQuantity: warehouse.safetyQuantity,
      status: warehouse.status,
    })),
    recentMovements: dto.recentMovements.map((movement) => ({ ...movement })),
  }
}

// 재고 목록. 권한 범위는 서버에서
async function getList(request: StockListRequest, signal?: AbortSignal): Promise<StockPage> {
  const response = await client.get<ApiResponse<PageResponse<StockSummaryDto>>>('/stocks', {
    params: request,
    signal,
  })
  const data = unwrap(response)
  return {
    stocks: data.content.map(toStock),
    page: data.page,
    size: data.size,
    totalElements: data.totalElements,
    totalPages: data.totalPages,
  }
}

// 상단 KPI 집계
async function getOverview(signal?: AbortSignal): Promise<StockOverview> {
  const response = await client.get<ApiResponse<StockOverviewDto>>('/stocks/overview', { signal })
  return { ...unwrap(response) }
}

// 부품별 재고 상세 (오른쪽 패널). 목록 필터와 관계없이 권한 범위 전체
async function getItemDetail(itemId: number, signal?: AbortSignal): Promise<ItemStockDetail> {
  const response = await client.get<ApiResponse<ItemStockDetailDto>>(`/stocks/items/${itemId}`, {
    signal,
  })
  return toItemStockDetail(unwrap(response))
}

// 조정 모달을 열 때 현재고와 version(조정 저장 때 그대로 보냄)
async function getCurrentQuantity(
  itemId: number,
  warehouseId: number,
  signal?: AbortSignal,
): Promise<CurrentStock> {
  const response = await client.get<ApiResponse<CurrentStockDto>>('/stocks/current-quantity', {
    params: { itemId, warehouseId },
    signal,
  })
  return { ...unwrap(response) }
}

// 재고 조정. 같은 제출의 재시도는 같은 Idempotency-Key로 보내 두 번 조정되지 않게 한다
async function adjust(request: StockAdjustmentRequest, idempotencyKey: string): Promise<Stock> {
  const response = await client.post<ApiResponse<StockSummaryDto>>('/stocks/adjustments', request, {
    headers: { 'Idempotency-Key': idempotencyKey },
  })
  return toStock(unwrap(response))
}

export const stockRepository = {
  getList,
  getOverview,
  getItemDetail,
  getCurrentQuantity,
  adjust,
}
