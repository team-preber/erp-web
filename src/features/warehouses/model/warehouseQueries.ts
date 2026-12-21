import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  WAREHOUSE_BRANCH_PAGE_SIZE,
  WAREHOUSE_DEFAULT_SORT,
  WAREHOUSE_TYPE,
} from '@/features/warehouses/model/warehouse.constants'
import type {
  WarehouseListRequest,
  WarehouseCreateRequest,
  WarehouseUpdateRequest,
} from '@/features/warehouses/model/warehouse.types'
import { stockKeys } from '@/features/stocks/model/stockKeys'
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

// 권역의 담당 지점 표. 10건씩 스크롤로 이어 받는다
export function useWarehouseBranches(hqId: number | null) {
  return useInfiniteQuery({
    queryKey: warehouseKeys.branches(hqId ?? 0),
    queryFn: ({ pageParam, signal }) =>
      warehouseRepository.getList(
        {
          type: WAREHOUSE_TYPE.BRANCH,
          supplyWarehouseId: hqId ?? undefined,
          sort: WAREHOUSE_DEFAULT_SORT,
          page: pageParam,
          size: WAREHOUSE_BRANCH_PAGE_SIZE,
        },
        signal,
      ),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
    enabled: hqId !== null,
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

// 재고 화면 창고 필터 선택지 (본사 역할: 활성 창고 전체)
export function useActiveWarehouses(isEnabled: boolean) {
  return useQuery({
    queryKey: warehouseKeys.activeAll(),
    queryFn: ({ signal }) => warehouseRepository.getAllActive(signal),
    enabled: isEnabled,
  })
}

// 사용자 소속 지점 선택지 (활성 지점 창고 전체), users 도메인에 공개 (예외)
// 창고 등록 · 수정 · 비활성화하면 warehouseKeys.all invalidate로 같이 갱신된다
export function useBranchWarehouses() {
  return useQuery({
    queryKey: warehouseKeys.activeBranches(),
    queryFn: ({ signal }) => warehouseRepository.getAllActiveBranches(signal),
    staleTime: 5 * 60_000, // 5분
  })
}

// 재고 이력 창고 필터 선택지 (본사 역할: 비활성 포함 전체)
export function useAllWarehouses(isEnabled: boolean) {
  return useQuery({
    queryKey: warehouseKeys.allWithInactive(),
    queryFn: ({ signal }) => warehouseRepository.getAll(signal),
    enabled: isEnabled,
  })
}

// 내 소속 창고 (지점 역할)
export function useMyWarehouse(isEnabled: boolean) {
  return useQuery({
    queryKey: warehouseKeys.mine(),
    queryFn: ({ signal }) => warehouseRepository.getMine(signal),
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
    mutationFn: (request: WarehouseCreateRequest) => warehouseRepository.create(request),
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
      request: WarehouseUpdateRequest
    }) => warehouseRepository.update(warehouseId, request),
    onSuccess: invalidate,
    meta: { skipErrorToast: true },
  })
}

// 재고가 남은 창고도 비활성화할 수 있어, 재고 조회(활성 창고만 보여 줌)도 다시 받게 한다
export function useChangeWarehouseStatus() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateWarehouses()
  return useMutation({
    mutationFn: ({ warehouseId, isActive }: { warehouseId: number; isActive: boolean }) =>
      warehouseRepository.changeStatus(warehouseId, { active: isActive }),
    onSuccess: () => {
      invalidate()
      void queryClient.invalidateQueries({ queryKey: stockKeys.all })
    },
    meta: { skipErrorToast: true },
  })
}
