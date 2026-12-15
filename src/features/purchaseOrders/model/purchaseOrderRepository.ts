import type {
  PurchaseOrderActor,
  PurchaseOrderCancelRequest,
  PurchaseOrderCreateRequest,
  PurchaseOrderDetail,
  PurchaseOrderDetailDto,
  PurchaseOrderItemOptionPage,
  PurchaseOrderItemOptionPageDto,
  PurchaseOrderItemOptionsRequest,
  PurchaseOrderListRequest,
  PurchaseOrderOverview,
  PurchaseOrderOverviewDto,
  PurchaseOrderOverviewRequest,
  PurchaseOrderPage,
  PurchaseOrderReceiveRequest,
  PurchaseOrderSummary,
  PurchaseOrderSummaryDto,
} from '@/features/purchaseOrders/model/purchaseOrder.types'
import type { Role } from '@/shared/auth/permissions'
import { client } from '@/shared/api/client'
import type { ApiResponse, PageResponse } from '@/shared/api/types'
import { unwrap } from '@/shared/api/unwrap'

function toPurchaseOrderSummary(dto: PurchaseOrderSummaryDto): PurchaseOrderSummary {
  return {
    id: dto.id,
    orderNumber: dto.orderNumber,
    vendorName: dto.vendorName,
    warehouseName: dto.warehouseName,
    status: dto.status,
    expectedArrivalDate: dto.expectedArrivalDate,
    lineCount: dto.lineCount,
    totalQuantity: dto.totalQuantity,
    totalAmount: dto.totalAmount,
    isOverdue: dto.overdue,
    createdAt: dto.createdAt,
  }
}

function toActor(name: string | null, role: Role | null): PurchaseOrderActor {
  return { name, role }
}

function toPurchaseOrderDetail(dto: PurchaseOrderDetailDto): PurchaseOrderDetail {
  return {
    ...toPurchaseOrderSummary(dto),
    vendorCode: dto.vendorCode,
    updatedAt: dto.updatedAt,
    memo: dto.memo,
    createdBy: toActor(dto.createdByName, dto.createdByRole),
    confirmedBy: toActor(dto.confirmedByName, dto.confirmedByRole),
    confirmedAt: dto.confirmedAt,
    receiptDate: dto.receiptDate,
    receiptMemo: dto.receiptMemo,
    cancelReason: dto.cancelReason,
    lines: dto.lines.map((line) => ({
      lineNumber: line.lineNumber,
      itemSku: line.itemSku,
      itemName: line.itemName,
      unit: line.unit,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      lineAmount: line.lineAmount,
      currentQuantity: line.currentQuantity,
    })),
    histories: dto.histories.map((history) => ({
      id: history.id,
      status: history.newStatus,
      actor: toActor(history.actorName, history.actorRole),
      createdAt: history.createdAt,
    })),
    isStockUnavailable: dto.stockUnavailable,
  }
}

// 구매 주문 목록
async function getList(
  request: PurchaseOrderListRequest,
  signal?: AbortSignal,
): Promise<PurchaseOrderPage> {
  const response = await client.get<ApiResponse<PageResponse<PurchaseOrderSummaryDto>>>(
    '/purchase-orders',
    { params: request, signal },
  )
  const data = unwrap(response)
  return {
    orders: data.content.map(toPurchaseOrderSummary),
    page: data.page,
    size: data.size,
    totalElements: data.totalElements,
    totalPages: data.totalPages,
  }
}

// KPI 카드 집계
async function getOverview(
  request: PurchaseOrderOverviewRequest,
  signal?: AbortSignal,
): Promise<PurchaseOrderOverview> {
  const response = await client.get<ApiResponse<PurchaseOrderOverviewDto>>(
    '/purchase-orders/overview',
    { params: request, signal },
  )
  return unwrap(response)
}

// 구매 주문 상세
async function getDetail(
  purchaseOrderId: number,
  signal?: AbortSignal,
): Promise<PurchaseOrderDetail> {
  const response = await client.get<ApiResponse<PurchaseOrderDetailDto>>(
    `/purchase-orders/${purchaseOrderId}`,
    { signal },
  )
  return toPurchaseOrderDetail(unwrap(response))
}

// 확정 (DRAFT → CONFIRMED). 응답은 주문 목록 행 한 건
async function confirm(purchaseOrderId: number): Promise<PurchaseOrderSummary> {
  const response = await client.post<ApiResponse<PurchaseOrderSummaryDto>>(
    `/purchase-orders/${purchaseOrderId}/confirm`,
  )
  return toPurchaseOrderSummary(unwrap(response))
}

// 전량 입고 (CONFIRMED → RECEIVED). 응답은 상세
async function receive(
  purchaseOrderId: number,
  request: PurchaseOrderReceiveRequest,
): Promise<PurchaseOrderDetail> {
  const response = await client.post<ApiResponse<PurchaseOrderDetailDto>>(
    `/purchase-orders/${purchaseOrderId}/receive`,
    request,
  )
  return toPurchaseOrderDetail(unwrap(response))
}

// 취소 (DRAFT, 입고 전 CONFIRMED → CANCELED). 응답은 주문 목록 행 한 건
async function cancel(
  purchaseOrderId: number,
  request: PurchaseOrderCancelRequest,
): Promise<PurchaseOrderSummary> {
  const response = await client.post<ApiResponse<PurchaseOrderSummaryDto>>(
    `/purchase-orders/${purchaseOrderId}/cancel`,
    request,
  )
  return toPurchaseOrderSummary(unwrap(response))
}

// 등록 화면 부품 선택 목록 (현재고/안전 부족 순)
async function getItemOptions(
  request: PurchaseOrderItemOptionsRequest,
  signal?: AbortSignal,
): Promise<PurchaseOrderItemOptionPage> {
  const response = await client.get<ApiResponse<PurchaseOrderItemOptionPageDto>>(
    '/purchase-orders/item-options',
    { params: request, signal },
  )
  const data = unwrap(response)
  return {
    options: data.content.map((dto) => ({
      itemId: dto.itemId,
      sku: dto.sku,
      name: dto.name,
      categoryText: dto.categoryPath.join(' › '),
      unit: dto.unit,
      currentQuantity: dto.currentQuantity,
      safetyQuantity: dto.safetyQuantity,
      isShortage: dto.shortage,
      unitPrice: dto.unitPrice,
    })),
    matchedCount: data.matchedCount,
    shortageCount: data.shortageCount,
    page: data.page,
    totalElements: data.totalElements,
    hasNext: data.hasNext,
  }
}

// 등록 (DRAFT). 응답은 주문 목록 행과 같은 형식 한 건
async function create(request: PurchaseOrderCreateRequest): Promise<PurchaseOrderSummary> {
  const response = await client.post<ApiResponse<PurchaseOrderSummaryDto>>(
    '/purchase-orders',
    request,
  )
  return toPurchaseOrderSummary(unwrap(response))
}

export const purchaseOrderRepository = {
  getItemOptions,
  create,
  getList,
  getOverview,
  getDetail,
  confirm,
  receive,
  cancel,
}
