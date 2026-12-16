import type {
  VendorListRequest,
  VendorOptionsRequest,
  VendorPurchaseOrdersRequest,
} from '@/features/vendors/model/vendor.types'

export const vendorKeys = {
  all: ['vendors'] as const,
  options: (request: VendorOptionsRequest) => [...vendorKeys.all, 'options', request] as const,
  lists: () => [...vendorKeys.all, 'list'] as const,
  list: (request: VendorListRequest) => [...vendorKeys.lists(), request] as const,
  details: () => [...vendorKeys.all, 'detail'] as const,
  detail: (vendorId: number) => [...vendorKeys.details(), vendorId] as const,
  purchaseOrders: (vendorId: number, request: VendorPurchaseOrdersRequest) =>
    [...vendorKeys.detail(vendorId), 'purchaseOrders', request] as const,
}
