import type {
  VendorOption,
  VendorOptionDto,
  VendorOptionsRequest,
} from '@/features/vendors/model/vendor.types'
import { client } from '@/shared/api/client'
import type { ApiResponse } from '@/shared/api/types'
import { unwrap } from '@/shared/api/unwrap'

function toVendorOption(dto: VendorOptionDto): VendorOption {
  return { id: dto.id, code: dto.code, name: dto.name, isActive: dto.active }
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

export const vendorRepository = {
  getOptions,
}
