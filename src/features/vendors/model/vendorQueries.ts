import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { VENDOR_PURCHASE_ORDER_PAGE_SIZE } from '@/features/vendors/model/vendor.constants'
import type {
  VendorListRequest,
  VendorOptionsRequest,
  VendorPurchaseOrdersFilter,
  VendorWriteRequest,
} from '@/features/vendors/model/vendor.types'
import { vendorKeys } from '@/features/vendors/model/vendorKeys'
import { vendorRepository } from '@/features/vendors/model/vendorRepository'

// 공급사 드롭다운 선택지 (구매 주문 목록 필터, 신규 주문)
export function useVendorOptions(request: VendorOptionsRequest = {}) {
  return useQuery({
    queryKey: vendorKeys.options(request),
    queryFn: ({ signal }) => vendorRepository.getOptions(request, signal),
  })
}

// 공급사 관리 목록. 페이지 번호로 이동한다
export function useVendorList(request: VendorListRequest) {
  return useQuery({
    queryKey: vendorKeys.list(request),
    queryFn: ({ signal }) => vendorRepository.getList(request, signal),
    // 조건을 바꿔 다시 조회하는 동안 이전 목록을 유지해 표가 깜빡이지 않게 한다
    placeholderData: keepPreviousData,
  })
}

// 공급사 상세 + 거래 요약
export function useVendorDetail(vendorId: number) {
  return useQuery({
    queryKey: vendorKeys.detail(vendorId),
    queryFn: ({ signal }) => vendorRepository.getOne(vendorId, signal),
    enabled: vendorId > 0,
  })
}

// 공급사 거래 이력. 10건씩 스크롤로 이어 받는다
export function useVendorPurchaseOrders(vendorId: number, filter: VendorPurchaseOrdersFilter) {
  return useInfiniteQuery({
    queryKey: vendorKeys.purchaseOrders(vendorId, filter),
    queryFn: ({ pageParam, signal }) =>
      vendorRepository.getPurchaseOrders(
        vendorId,
        { ...filter, page: pageParam, size: VENDOR_PURCHASE_ORDER_PAGE_SIZE },
        signal,
      ),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
    enabled: vendorId > 0,
  })
}

// 목록을 다시 받아오게 한다 (공급사가 그사이 없어졌을 때)
export function useRefreshVendorLists() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: vendorKeys.lists() })
}

// 등록, 수정, 상태 변경 뒤: 관리 목록, 상세, 구매 주문 화면의 공급사 선택지를 모두 다시 받는다
function useInvalidateVendors() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: vendorKeys.all })
}

// 실패 안내는 폼 칸, 확인창 쪽에서 직접 하므로 공통 토스트를 끈다
export function useCreateVendor() {
  const invalidate = useInvalidateVendors()
  return useMutation({
    mutationFn: (request: VendorWriteRequest) => vendorRepository.create(request),
    onSuccess: invalidate,
    meta: { skipErrorToast: true },
  })
}

export function useUpdateVendor() {
  const invalidate = useInvalidateVendors()
  return useMutation({
    mutationFn: ({ vendorId, request }: { vendorId: number; request: VendorWriteRequest }) =>
      vendorRepository.update(vendorId, request),
    onSuccess: invalidate,
    meta: { skipErrorToast: true },
  })
}

export function useChangeVendorStatus() {
  const invalidate = useInvalidateVendors()
  return useMutation({
    mutationFn: ({ vendorId, isActive }: { vendorId: number; isActive: boolean }) =>
      vendorRepository.changeStatus(vendorId, { active: isActive }),
    onSuccess: invalidate,
    meta: { skipErrorToast: true },
  })
}
