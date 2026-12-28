import type { PurchaseOrderStatus } from '@/features/purchaseOrders/model/purchaseOrder.constants'
import type { Role } from '@/shared/auth/permissions'

// 서버 DTO

// PurchaseOrderSummary (목록 행, 등록,확정,취소 응답)
export type PurchaseOrderSummaryDto = {
  id: number
  orderNumber: string
  vendorId: number
  vendorCode: string
  vendorName: string
  warehouseId: number
  warehouseCode: string
  // Inventory에서 창고를 찾지 못하거나 입고 접수(202) 응답이면 null
  warehouseName: string | null
  status: PurchaseOrderStatus
  expectedArrivalDate: string
  lineCount: number
  // 단위가 섞이면 null
  totalQuantity: number | null
  totalAmount: number
  overdue: boolean
  createdAt: string
}

// status는 반복 쿼리 (status=DRAFT&status=CONFIRMED)
export type PurchaseOrderListRequest = {
  keyword?: string
  status: PurchaseOrderStatus[]
  vendorId?: number
  warehouseId?: number
  from: string
  to: string
  overdue?: boolean
  sort: string
  page: number
  size: number
}

// KPI는 목록의 상태,overdue,페이지,정렬과 무관하게 집계
export type PurchaseOrderOverviewRequest = {
  vendorId?: number
  warehouseId?: number
  from: string
  to: string
}

export type PurchaseOrderOverviewDto = {
  totalCount: number
  draftCount: number
  confirmedCount: number
  overdueCount: number
}

// 화면 모델

export type PurchaseOrderSummary = {
  id: number
  orderNumber: string
  vendorName: string
  warehouseName: string
  status: PurchaseOrderStatus
  expectedArrivalDate: string
  lineCount: number
  totalQuantity: number | null
  totalAmount: number
  isOverdue: boolean
  createdAt: string
}

export type PurchaseOrderPage = {
  orders: PurchaseOrderSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type PurchaseOrderOverview = PurchaseOrderOverviewDto

// 상세 (PurchaseOrderDetail = Summary + 아래)

export type PurchaseOrderLineDto = {
  lineNumber: number
  itemSku: string
  itemName: string
  unit: string
  quantity: number
  unitPrice: number
  lineAmount: number
  // 조회 시점 납품 창고 현재고. 재고 조회 실패면 null
  currentQuantity: number | null
}

export type PurchaseOrderHistoryDto = {
  id: number
  // 이 이력으로 바뀐 상태 (DRAFT=등록, CONFIRMED=확정 또는 입고 거절, RECEIVING=입고 접수, RECEIVED=입고, CANCELED=취소)
  newStatus: PurchaseOrderStatus
  actorUserId: number
  actorName: string
  actorRole: Role
  createdAt: string
}

export type PurchaseOrderDetailDto = PurchaseOrderSummaryDto & {
  updatedAt: string
  memo: string | null
  createdByUserId: number
  createdByName: string | null
  createdByRole: Role
  confirmedByUserId: number | null
  confirmedByName: string | null
  confirmedByRole: Role | null
  receivedByUserId: number | null
  receivedByName: string | null
  receivedByRole: Role | null
  canceledByUserId: number | null
  canceledByName: string | null
  canceledByRole: Role | null
  confirmedAt: string | null
  receivedAt: string | null
  canceledAt: string | null
  receiptDate: string | null
  receiptMemo: string | null
  // 마지막 입고가 거절된 사유 (거절된 적이 없거나 다시 접수하면 null)
  receiptFailureReason: string | null
  cancelReason: string | null
  lines: PurchaseOrderLineDto[]
  histories: PurchaseOrderHistoryDto[]
  stockUnavailable: boolean
}

export type PurchaseOrderReceiveRequest = {
  receiptDate: string
  receiptMemo: string | null
}

export type PurchaseOrderCancelRequest = {
  cancelReason: string
}

export type PurchaseOrderActor = {
  name: string | null
  role: Role | null
}

export type PurchaseOrderLine = {
  lineNumber: number
  itemSku: string
  itemName: string
  unit: string
  quantity: number
  unitPrice: number
  lineAmount: number
  currentQuantity: number | null
}

export type PurchaseOrderHistory = {
  id: number
  status: PurchaseOrderStatus
  actor: PurchaseOrderActor
  createdAt: string
}

export type PurchaseOrderDetail = PurchaseOrderSummary & {
  vendorCode: string
  updatedAt: string
  memo: string | null
  createdBy: PurchaseOrderActor
  confirmedBy: PurchaseOrderActor
  confirmedAt: string | null
  receiptDate: string | null
  receiptMemo: string | null
  receiptFailureReason: string | null
  cancelReason: string | null
  lines: PurchaseOrderLine[]
  histories: PurchaseOrderHistory[]
  isStockUnavailable: boolean
}

// 등록은 항상 DRAFT (confirm=false) 확정은 상세에서만
export type PurchaseOrderCreateRequest = {
  vendorId: number
  warehouseId: number
  expectedArrivalDate: string
  memo: string | null
  lines: { itemId: number; quantity: number; unitPrice: number }[]
  confirm: false
}
