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

export type VendorListRequest = {
  keyword?: string
  categoryId?: number
  active?: boolean
  sort: string
  page: number
  size: number
}

// 등록 요청. 공급사코드는 서버가 만든다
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
