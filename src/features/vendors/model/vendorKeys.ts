import type { VendorListRequest, VendorOptionsRequest } from '@/features/vendors/model/vendor.types'

export const vendorKeys = {
  all: ['vendors'] as const,
  options: (request: VendorOptionsRequest) => [...vendorKeys.all, 'options', request] as const,
  lists: () => [...vendorKeys.all, 'list'] as const,
  list: (request: VendorListRequest) => [...vendorKeys.lists(), request] as const,
}
