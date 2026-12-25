import type {
  ChangeVendorStatusRequest,
  Vendor,
  VendorDetail,
  VendorDetailDto,
  VendorDto,
  VendorListRequest,
  VendorOption,
  VendorOptionDto,
  VendorOptionsRequest,
  VendorPage,
  VendorPurchaseOrder,
  VendorPurchaseOrderDto,
  VendorPurchaseOrderPage,
  VendorPurchaseOrdersRequest,
  VendorWriteRequest,
} from '@/features/vendors/model/vendor.types'
import { client } from '@/shared/api/client'
import type { ApiResponse, PageResponse } from '@/shared/api/types'
import { unwrap } from '@/shared/api/unwrap'

function toVendorOption(dto: VendorOptionDto): VendorOption {
  return { id: dto.id, code: dto.code, name: dto.name, isActive: dto.active }
}

// 기존 공급사는 담당자, 연락처가 비어 있을 수 있다
function toVendor(dto: VendorDto): Vendor {
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    categories: dto.categories.map((category) => ({
      id: category.categoryId,
      name: category.categoryName,
    })),
    contactName: dto.contactName ?? '',
    phone: dto.phone ?? '',
    paymentTerms: dto.paymentTerms,
    isActive: dto.active,
    lastConfirmedAt: dto.lastConfirmedAt,
  }
}

function toVendorDetail(dto: VendorDetailDto): VendorDetail {
  const { summary } = dto
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    categories: dto.categories.map((category) => ({
      id: category.categoryId,
      name: category.categoryName,
    })),
    contactName: dto.contactName ?? '',
    phone: dto.phone ?? '',
    orderEmail: dto.orderEmail ?? '',
    paymentTerms: dto.paymentTerms,
    address: dto.address ?? '',
    memo: dto.memo ?? '',
    isActive: dto.active,
    totalOrderCount: summary.totalOrderCount,
    totalTransactionAmount: summary.totalTransactionAmount,
    inProgressOrderCount: summary.inProgressOrderCount,
    lastConfirmedAt: summary.lastConfirmedAt,
    statusCounts: {
      DRAFT: summary.statusCounts.draft,
      CONFIRMED: summary.statusCounts.confirmed,
      RECEIVING: summary.statusCounts.receiving ?? 0,
      RECEIVED: summary.statusCounts.received,
      CANCELED: summary.statusCounts.canceled,
    },
  }
}

// 창고명, 작성자를 찾지 못하면 null로 온다
function toVendorPurchaseOrder(dto: VendorPurchaseOrderDto): VendorPurchaseOrder {
  return {
    id: dto.id,
    orderNumber: dto.orderNumber,
    status: dto.status,
    confirmedAt: dto.confirmedAt,
    expectedArrivalDate: dto.expectedArrivalDate,
    receiptDate: dto.receiptDate,
    warehouseName: dto.warehouseName ?? '',
    lineCount: dto.lineCount,
    totalAmount: dto.totalAmount,
    createdByName: dto.createdByName ?? '',
  }
}

// 공급사 선택 목록 (페이지 없이 전체, 이름순)
async function getOptions(
  request: VendorOptionsRequest,
  signal?: AbortSignal,
): Promise<VendorOption[]> {
  const response = await client.get<ApiResponse<VendorOptionDto[]>>('/vendors/options', {
    params: request,
    signal,
  })
  return unwrap(response).map(toVendorOption)
}

// 공급사 관리 목록
async function getList(request: VendorListRequest, signal?: AbortSignal): Promise<VendorPage> {
  const response = await client.get<ApiResponse<PageResponse<VendorDto>>>('/vendors', {
    params: request,
    signal,
  })
  const data = unwrap(response)
  return {
    vendors: data.content.map(toVendor),
    page: data.page,
    totalElements: data.totalElements,
    totalPages: data.totalPages,
    hasNext: data.hasNext,
  }
}

// 공급사 상세 + 거래 요약. 비활성 공급사도 조회된다
async function getOne(vendorId: number, signal?: AbortSignal): Promise<VendorDetail> {
  const response = await client.get<ApiResponse<VendorDetailDto>>(`/vendors/${vendorId}`, {
    signal,
  })
  return toVendorDetail(unwrap(response))
}

// 공급사 거래 이력 (확정 시각 최신순, 미확정은 뒤로)
async function getPurchaseOrders(
  vendorId: number,
  request: VendorPurchaseOrdersRequest,
  signal?: AbortSignal,
): Promise<VendorPurchaseOrderPage> {
  const response = await client.get<ApiResponse<PageResponse<VendorPurchaseOrderDto>>>(
    `/vendors/${vendorId}/purchase-orders`,
    { params: request, signal },
  )
  const data = unwrap(response)
  return {
    purchaseOrders: data.content.map(toVendorPurchaseOrder),
    page: data.page,
    totalElements: data.totalElements,
    hasNext: data.hasNext,
  }
}

// 공급사 등록. 공급사코드는 서버가 만들어 응답에 담아 준다
async function create(request: VendorWriteRequest): Promise<Vendor> {
  const response = await client.post<ApiResponse<VendorDto>>('/vendors', request)
  return toVendor(unwrap(response))
}

// 공급사 수정 (전체 교체). 코드, 활성 여부는 바꾸지 않는다
async function update(vendorId: number, request: VendorWriteRequest): Promise<Vendor> {
  const response = await client.put<ApiResponse<VendorDto>>(`/vendors/${vendorId}`, request)
  return toVendor(unwrap(response))
}

// 활성 상태 변경. 같은 상태로 다시 보내도 200
async function changeStatus(vendorId: number, request: ChangeVendorStatusRequest): Promise<Vendor> {
  const response = await client.patch<ApiResponse<VendorDto>>(
    `/vendors/${vendorId}/status`,
    request,
  )
  return toVendor(unwrap(response))
}

export const vendorRepository = {
  getOptions,
  getList,
  getOne,
  getPurchaseOrders,
  create,
  update,
  changeStatus,
}
