import type {
  PurchaseOrderListRequest,
  PurchaseOrderOverview,
  PurchaseOrderOverviewDto,
  PurchaseOrderOverviewRequest,
  PurchaseOrderPage,
  PurchaseOrderSummary,
  PurchaseOrderSummaryDto,
} from '@/features/purchaseOrders/model/purchaseOrder.types'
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

export const purchaseOrderRepository = {
  getList,
  getOverview,
}
