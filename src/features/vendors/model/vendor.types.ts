import type { PurchaseOrderStatus } from '@/features/purchaseOrders/model/purchaseOrder.constants'
import type { PaymentTerms } from '@/features/vendors/model/vendor.constants'

// 서버 응답, 요청

// 공급사 선택 목록 한 줄 (VendorOptionResponse)
export type VendorOptionDto = {
  id: number
  code: string
  name: string
  active: boolean
}

// active 생략: 거래 중단 포함 전체, true: 활성만 (신규 주문)
export type VendorOptionsRequest = {
  active?: boolean
}

// 담당 대분류 (Item 대분류 PK, 이름)
export type CategoryRefDto = {
  categoryId: number
  categoryName: string
}

// 목록,등록,수정,상태 변경 공통 요약 DTO (VendorResponse)
export type VendorDto = {
  id: number
  code: string
  name: string
  categories: CategoryRefDto[]
  contactName: string | null
  phone: string | null
  paymentTerms: PaymentTerms | null
  active: boolean
  lastConfirmedAt: string | null
}

// 상세 전용 DTO (VendorDetailResponse). 거래 요약은 전체 기간 기준
export type VendorDetailDto = {
  id: number
  code: string
  name: string
  categories: CategoryRefDto[]
  contactName: string | null
  phone: string | null
  orderEmail: string | null
  paymentTerms: PaymentTerms | null
  address: string | null
  memo: string | null
  active: boolean
  summary: {
    totalOrderCount: number
    totalTransactionAmount: number
    inProgressOrderCount: number
    lastConfirmedAt: string | null
    statusCounts: {
      draft: number
      confirmed: number
      receiving: number
      received: number
      canceled: number
    }
  }
}

// 공급사 거래 이력 한 줄 (VendorPurchaseOrderResponse)
export type VendorPurchaseOrderDto = {
  id: number
  orderNumber: string
  status: PurchaseOrderStatus
  confirmedAt: string | null
  expectedArrivalDate: string | null
  receiptDate: string | null
  warehouseName: string | null
  lineCount: number
  totalAmount: number
  createdByName: string | null
}

// 상태 생략: 취소 포함 전체
export type VendorPurchaseOrdersRequest = {
  status?: PurchaseOrderStatus
  page: number
  size: number
}

// 거래 이력 조건 (페이지는 스크롤로 이어 받는다)
export type VendorPurchaseOrdersFilter = Pick<VendorPurchaseOrdersRequest, 'status'>

export type VendorListRequest = {
  keyword?: string
  categoryId?: number
  active?: boolean
  sort: string
  page: number
  size: number
}

// 등록, 수정 요청. 공급사코드는 서버가 만든다
// 수정은 전체 교체라 모달에 없는 값(주소 포함)도 상세 값을 그대로 보내야 유지
export type VendorWriteRequest = {
  name: string
  categoryIds: number[]
  contactName: string
  phone: string
  orderEmail: string | null
  paymentTerms: PaymentTerms | null
  memo: string | null
  address: string | null
}

export type ChangeVendorStatusRequest = {
  active: boolean
}

// 화면 모델

export type VendorOption = {
  id: number
  code: string
  name: string
  isActive: boolean
}

export type VendorCategory = {
  id: number
  name: string
}

export type Vendor = {
  id: number
  code: string
  name: string
  categories: VendorCategory[]
  contactName: string
  phone: string
  paymentTerms: PaymentTerms | null
  isActive: boolean
  lastConfirmedAt: string | null
}

export type VendorPage = {
  vendors: Vendor[]
  page: number
  totalElements: number
  totalPages: number
  hasNext: boolean
}

export type VendorStatusCounts = Record<PurchaseOrderStatus, number>

export type VendorDetail = {
  id: number
  code: string
  name: string
  categories: VendorCategory[]
  contactName: string
  phone: string
  orderEmail: string
  paymentTerms: PaymentTerms | null
  address: string
  memo: string
  isActive: boolean
  totalOrderCount: number
  totalTransactionAmount: number
  inProgressOrderCount: number
  lastConfirmedAt: string | null
  statusCounts: VendorStatusCounts
}

export type VendorPurchaseOrder = {
  id: number
  orderNumber: string
  status: PurchaseOrderStatus
  confirmedAt: string | null
  expectedArrivalDate: string | null
  receiptDate: string | null
  warehouseName: string
  lineCount: number
  totalAmount: number
  createdByName: string
}

export type VendorPurchaseOrderPage = {
  purchaseOrders: VendorPurchaseOrder[]
  page: number
  totalElements: number
  hasNext: boolean
}
