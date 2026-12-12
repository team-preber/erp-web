import type {
  StockMovement,
  StockMovementDetail,
  StockMovementDetailDto,
  StockMovementDto,
  StockMovementListRequest,
  StockMovementPage,
} from '@/features/stocks/model/stockMovement.types'
import { client } from '@/shared/api/client'
import type { ApiResponse, PageResponse } from '@/shared/api/types'
import { unwrap } from '@/shared/api/unwrap'

function toStockMovement(dto: StockMovementDto): StockMovement {
  return {
    id: dto.id,
    itemSku: dto.itemSku,
    itemName: dto.itemName,
    unit: dto.unit,
    warehouseName: dto.warehouseName,
    movementType: dto.movementType,
    deltaQuantity: dto.deltaQuantity,
    referenceType: dto.referenceType,
    referenceNumber: dto.referenceNumber,
    createdAt: dto.createdAt,
    dayMovementCount: dto.dayMovementCount,
  }
}

function toStockMovementDetail(dto: StockMovementDetailDto): StockMovementDetail {
  return {
    id: dto.id,
    itemSku: dto.itemSku,
    itemName: dto.itemName,
    unit: dto.unit,
    warehouseCode: dto.warehouseCode,
    warehouseName: dto.warehouseName,
    movementType: dto.movementType,
    deltaQuantity: dto.deltaQuantity,
    previousQuantity: dto.previousQuantity,
    newQuantity: dto.newQuantity,
    referenceType: dto.referenceType,
    referenceId: dto.referenceId,
    referenceNumber: dto.referenceNumber,
    reason: dto.reason,
    memo: dto.memo,
    actorEmployeeNumber: dto.actorEmployeeNumber,
    actorName: dto.actorName,
    createdAt: dto.createdAt,
    inputMethod: dto.inputMethod,
    // 지점 직원은 단가 조회 x
    hasAmount: 'unitPrice' in dto,
    unitPrice: dto.unitPrice ?? null,
    totalAmount: dto.totalAmount ?? null,
  }
}

// 재고 이력 목록
async function getList(
  request: StockMovementListRequest,
  signal?: AbortSignal,
): Promise<StockMovementPage> {
  const response = await client.get<ApiResponse<PageResponse<StockMovementDto>>>(
    '/stock-movements',
    { params: request, signal },
  )
  const data = unwrap(response)
  return {
    movements: data.content.map(toStockMovement),
    page: data.page,
    size: data.size,
    totalElements: data.totalElements,
    totalPages: data.totalPages,
  }
}

// 재고 이동 상세 - 원장 PK
async function getOne(movementId: number, signal?: AbortSignal): Promise<StockMovementDetail> {
  const response = await client.get<ApiResponse<StockMovementDetailDto>>(
    `/stock-movements/${movementId}`,
    { signal },
  )
  return toStockMovementDetail(unwrap(response))
}

export const stockMovementRepository = {
  getList,
  getOne,
}
