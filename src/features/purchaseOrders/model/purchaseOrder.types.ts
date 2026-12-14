import type { PurchaseOrderStatus } from '@/features/purchaseOrders/model/purchaseOrder.constants'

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
  warehouseName: string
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
