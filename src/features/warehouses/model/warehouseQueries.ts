import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  WAREHOUSE_DEFAULT_SORT,
  WAREHOUSE_TYPE,
} from '@/features/warehouses/model/warehouse.constants'
import type {
  WarehouseListRequest,
  WarehouseWriteRequest,
} from '@/features/warehouses/model/warehouse.types'
import { warehouseKeys } from '@/features/warehouses/model/warehouseKeys'
import { warehouseRepository } from '@/features/warehouses/model/warehouseRepository'

// 창고 목록. 페이지 번호로 이동한다
export function useWarehouseList(request: WarehouseListRequest) {
  return useQuery({
    queryKey: warehouseKeys.list(request),
    queryFn: ({ signal }) => warehouseRepository.getList(request, signal),
    // 조건을 바꿔 다시 조회하는 동안 이전 목록을 유지해 표가 깜빡이지 않게 한다
    placeholderData: keepPreviousData,
  })
}

// 창고 상세
export function useWarehouse(warehouseId: number | null) {
  return useQuery({
    queryKey: warehouseKeys.detail(warehouseId ?? 0),
    queryFn: ({ signal }) => warehouseRepository.getOne(warehouseId ?? 0, signal),
    enabled: warehouseId !== null,
  })
}

// 권역의 담당 지점 표
export function useWarehouseBranches(hqId: number | null, page: number, size: number) {
  const request: WarehouseListRequest = {
    type: WAREHOUSE_TYPE.BRANCH,
    supplyWarehouseId: hqId ?? undefined,
    sort: WAREHOUSE_DEFAULT_SORT,
    page,
    size,
  }
  return useQuery({
    queryKey: warehouseKeys.list(request),
    queryFn: ({ signal }) => warehouseRepository.getList(request, signal),
    enabled: hqId !== null,
    placeholderData: keepPreviousData,
  })
}

// 목록을 다시 받아오게 한다 (상세에서 404를 만났을 때)
export function useRefreshWarehouseLists() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: warehouseKeys.lists() })
}

// 소속 권역 선택지 (활성 권역 전체). 등록,수정 모달에서만
export function useActiveHqs(isEnabled: boolean) {
  return useQuery({
    queryKey: warehouseKeys.activeHqs(),
    queryFn: ({ signal }) => warehouseRepository.getAllActiveHqs(signal),
    enabled: isEnabled,
  })
}

// 등록,수정,상태 변경 뒤: 목록,상세,권역 선택지를 모두 다시 받는다
// 상세 DTO에는 소속 권역 코드,지점 수가 있어 요약 응답으로 덮어쓸 수 없다
function useInvalidateWarehouses() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: warehouseKeys.all })
}

// 실패 안내는 폼 칸, 확인창 안에서 직접 하므로 공통 토스트를 끈다
export function useCreateWarehouse() {
  const invalidate = useInvalidateWarehouses()
  return useMutation({
    mutationFn: (request: WarehouseWriteRequest) => warehouseRepository.create(request),
    onSuccess: invalidate,
    meta: { skipErrorToast: true },
  })
}

export function useUpdateWarehouse() {
  const invalidate = useInvalidateWarehouses()
  return useMutation({
    mutationFn: ({
      warehouseId,
      request,
    }: {
      warehouseId: number
      request: WarehouseWriteRequest
    }) => warehouseRepository.update(warehouseId, request),
    onSuccess: invalidate,
    meta: { skipErrorToast: true },
  })
}

export function useChangeWarehouseStatus() {
  const invalidate = useInvalidateWarehouses()
  return useMutation({
    mutationFn: ({ warehouseId, isActive }: { warehouseId: number; isActive: boolean }) =>
      warehouseRepository.changeStatus(warehouseId, { active: isActive }),
    onSuccess: invalidate,
    meta: { skipErrorToast: true },
  })
}
