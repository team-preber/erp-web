import type {
  ChangeVendorStatusRequest,
  Vendor,
  VendorDto,
  VendorListRequest,
  VendorOption,
  VendorOptionDto,
  VendorOptionsRequest,
  VendorPage,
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

// 공급사 등록. 공급사코드는 서버가 만들어 응답에 담아 준다
async function create(request: VendorWriteRequest): Promise<Vendor> {
  const response = await client.post<ApiResponse<VendorDto>>('/vendors', request)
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
  create,
  changeStatus,
}
