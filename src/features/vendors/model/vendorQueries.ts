import { useQuery } from '@tanstack/react-query'
import type { VendorOptionsRequest } from '@/features/vendors/model/vendor.types'
import { vendorKeys } from '@/features/vendors/model/vendorKeys'
import { vendorRepository } from '@/features/vendors/model/vendorRepository'

// 공급사 드롭다운 선택지 (구매 주문 목록 필터, 신규 주문)
export function useVendorOptions(request: VendorOptionsRequest = {}) {
  return useQuery({
    queryKey: vendorKeys.options(request),
    queryFn: ({ signal }) => vendorRepository.getOptions(request, signal),
  })
}
