import { URGENCY } from '@/features/salesOrders/model/salesOrder.constants'
import type {
  SalesOrderApproveRequest,
  SalesOrderCancelRequest,
  SalesOrderCreateRequest,
  SalesOrderDetail,
  SalesOrderDetailDto,
  SalesOrderListRequest,
  SalesOrderOverview,
  SalesOrderOverviewDto,
  SalesOrderOverviewRequest,
  SalesOrderPage,
  SalesOrderReceiveRequest,
  SalesOrderRejectRequest,
  SalesOrderSummary,
  SalesOrderSummaryDto,
} from '@/features/salesOrders/model/salesOrder.types'
import { client } from '@/shared/api/client'
import type { ApiResponse, PageResponse } from '@/shared/api/types'
import { unwrap } from '@/shared/api/unwrap'

const BASE_URL = '/sales-orders'

function toSalesOrderSummary(dto: SalesOrderSummaryDto): SalesOrderSummary {
  return {
    id: dto.id,
    orderNumber: dto.orderNumber,
    status: dto.status,
    isUrgent: dto.urgency === URGENCY.URGENT,
    branchWarehouseName: dto.branchWarehouseName,
    requestedByUserId: dto.requestedByUserId,
    requestedByName: dto.requestedByName,
    requestedAt: dto.requestedAt,
    desiredArrivalDate: dto.desiredArrivalDate,
    isOverdue: dto.overdue,
    overdueDays: dto.overdueDays,
    lineCount: dto.lineCount,
    totalQuantity: dto.totalQuantity,
    actions: dto.availableActions,
  }
}

function toSalesOrderDetail(dto: SalesOrderDetailDto): SalesOrderDetail {
  return {
    ...toSalesOrderSummary(dto),
    shippingWarehouseId: dto.shippingWarehouseId,
    shippingWarehouseName: dto.shippingWarehouseName,
    requestMemo: dto.requestMemo ?? '',
    approvedByName: dto.approvedByName ?? '',
    approvedAt: dto.approvedAt ?? '',
    arrivalDate: dto.arrivalDate ?? '',
    arrivalMemo: dto.arrivalMemo ?? '',
    receivedByName: dto.receivedByName ?? '',
    receivedAt: dto.receivedAt ?? '',
    version: dto.version,
    lines: dto.lines.map((line) => ({
      lineNumber: line.lineNumber,
      itemId: line.itemId,
      itemSku: line.itemSku,
      itemName: line.itemName,
      unit: line.unit,
      isUrgent: line.urgency === URGENCY.URGENT,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      lineAmount: line.lineAmount,
    })),
    histories: dto.histories.map((history) => ({
      action: history.action,
      newStatus: history.newStatus,
      reasonCode: history.reasonCode,
      memo: history.memo ?? '',
      actorName: history.actorName,
      actorRole: history.actorRole,
      createdAt: history.createdAt,
    })),
  }
}

// API SO-01 목록 (화면 SO-01 본사 · SO-04 지점)
async function getList(
  request: SalesOrderListRequest,
  signal?: AbortSignal,
): Promise<SalesOrderPage> {
  const response = await client.get<ApiResponse<PageResponse<SalesOrderSummaryDto>>>(BASE_URL, {
    params: request,
    signal,
  })
  const data = unwrap(response)
  return {
    orders: data.content.map(toSalesOrderSummary),
    page: data.page,
    totalElements: data.totalElements,
    totalPages: data.totalPages,
    hasNext: data.hasNext,
  }
}

// API SO-02 KPI 카드. 목록 필터와 무관하다
async function getOverview(
  request: SalesOrderOverviewRequest,
  signal?: AbortSignal,
): Promise<SalesOrderOverview> {
  const response = await client.get<ApiResponse<SalesOrderOverviewDto>>(`${BASE_URL}/overview`, {
    params: request,
    signal,
  })
  return unwrap(response)
}

// API SO-03 상세 (화면 SO-02 · SO-06)
async function getDetail(salesOrderId: number, signal?: AbortSignal): Promise<SalesOrderDetail> {
  const response = await client.get<ApiResponse<SalesOrderDetailDto>>(
    `${BASE_URL}/${salesOrderId}`,
    { signal },
  )
  return toSalesOrderDetail(unwrap(response))
}

// API SO-04 요청 등록 (화면 SO-05)
async function create(request: SalesOrderCreateRequest): Promise<SalesOrderSummary> {
  const response = await client.post<ApiResponse<SalesOrderSummaryDto>>(BASE_URL, request)
  return toSalesOrderSummary(unwrap(response))
}

// API SO-05 ~ 08 상태 변경. 응답은 목록 행(Summary)뿐이라 화면은 다시 조회한다
async function changeStatus(
  salesOrderId: number,
  action: 'approve' | 'reject' | 'cancel' | 'receive',
  request:
    | SalesOrderApproveRequest
    | SalesOrderRejectRequest
    | SalesOrderCancelRequest
    | SalesOrderReceiveRequest,
): Promise<SalesOrderSummary> {
  const response = await client.post<ApiResponse<SalesOrderSummaryDto>>(
    `${BASE_URL}/${salesOrderId}/${action}`,
    request,
  )
  return toSalesOrderSummary(unwrap(response))
}

export const salesOrderRepository = {
  getList,
  getOverview,
  getDetail,
  create,
  approve: (salesOrderId: number, request: SalesOrderApproveRequest) =>
    changeStatus(salesOrderId, 'approve', request),
  reject: (salesOrderId: number, request: SalesOrderRejectRequest) =>
    changeStatus(salesOrderId, 'reject', request),
  cancel: (salesOrderId: number, request: SalesOrderCancelRequest) =>
    changeStatus(salesOrderId, 'cancel', request),
  receive: (salesOrderId: number, request: SalesOrderReceiveRequest) =>
    changeStatus(salesOrderId, 'receive', request),
}
