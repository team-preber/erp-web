import type { VendorOptionsRequest } from '@/features/vendors/model/vendor.types'

export const vendorKeys = {
  all: ['vendors'] as const,
  options: (request: VendorOptionsRequest) => [...vendorKeys.all, 'options', request] as const,
}
