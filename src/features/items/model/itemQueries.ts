import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  useInfiniteQuery,
} from '@tanstack/react-query'
import type {
  CreateItemRequest,
  Item,
  ItemListRequest,
  ItemPage,
  PartOptionsRequest,
  UpdateItemRequest,
} from '@/features/items/model/item.types'
import { itemKeys } from '@/features/items/model/itemKeys'
import { itemRepository } from '@/features/items/model/itemRepository'

// 분류는 거의 바뀌지 않아 한 번 받으면 오래 재사용한다
const CATEGORY_STALE_TIME = 10 * 60 * 1000

// 부품 목록. 페이지 번호로 이동
export function useItemList(request: ItemListRequest) {
  return useQuery({
    queryKey: itemKeys.list(request),
    queryFn: ({ signal }) => itemRepository.getList(request, signal),
    // 조건을 바꿔 다시 조회하는 동안 이전 목록을 유지해 표가 깜빡이지 않게 한다
    placeholderData: keepPreviousData,
  })
}

// 대분류 목록 (CT-01, parentCategoryId 생략)
export function useRootCategories() {
  return useQuery({
    queryKey: itemKeys.categories(null),
    queryFn: () => itemRepository.getCategories(),
    staleTime: CATEGORY_STALE_TIME,
  })
}

// 선택한 대분류의 중분류 목록. 대분류가 없거나 하위가 없으면 조회하지 않음
export function useChildCategories(parentCategoryId: number | null) {
  return useQuery({
    queryKey: itemKeys.categories(parentCategoryId),
    queryFn: () => itemRepository.getCategories(parentCategoryId ?? undefined),
    enabled: parentCategoryId !== null,
    staleTime: CATEGORY_STALE_TIME,
  })
}

function replaceItemInPage(data: ItemPage | undefined, updated: Item): ItemPage | undefined {
  if (!data) return data
  return {
    ...data,
    items: data.items.map((item) => (item.id === updated.id ? updated : item)),
  }
}

// 수정,상태 변경 후: 목록은 해당 행만 갱신하고 재조회하지 않는다 (스크롤 위치 유지)
function applyUpdatedItem(queryClient: QueryClient, updated: Item) {
  queryClient.setQueriesData<ItemPage>({ queryKey: itemKeys.lists() }, (data) =>
    replaceItemInPage(data, updated),
  )
  // 다른 조건의 목록(예: 상태 필터)은 다음에 볼 때 새로 받도록 표시만 한다
  void queryClient.invalidateQueries({ queryKey: itemKeys.lists(), refetchType: 'none' })
  // 응답에 설명이 없어 상세 캐시에 넣지 않고 다시 받는다. return해야 다시 받을 때까지 저장 중으로 남는다
  return queryClient.invalidateQueries({ queryKey: itemKeys.detail(updated.id) })
}

// 부품 활성 상태 변경
export function useChangeItemStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, isActive }: { itemId: number; isActive: boolean }) =>
      itemRepository.changeStatus(itemId, { active: isActive }),
    onSuccess: (updated) => applyUpdatedItem(queryClient, updated),
    // 실패 토스트는 화면이 직접 띄운다
    meta: { skipErrorToast: true },
  })
}

// 부품 상세 -> itemId가 없으면 조회 X
export function useItem(itemId: number | null) {
  return useQuery({
    queryKey: itemKeys.detail(itemId ?? 0),
    queryFn: ({ signal }) => itemRepository.getOne(itemId ?? 0, signal),
    enabled: itemId !== null,
  })
}

// 부품 등록 -> 등록 후 목록은 1페이지부터 다시 받는다
export function useCreateItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: CreateItemRequest) => itemRepository.create(request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: itemKeys.lists() })
    },
    meta: { skipErrorToast: true },
  })
}

// 부품 수정
export function useUpdateItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, request }: { itemId: number; request: UpdateItemRequest }) =>
      itemRepository.update(itemId, request),
    onSuccess: (updated) => applyUpdatedItem(queryClient, updated),
    meta: { skipErrorToast: true },
  })
}

// 다른 사용자가 지운 부품을 만났을 때(404) 목록을 현재 조건으로 다시 받는다
export function useRefreshItemLists() {
  const queryClient = useQueryClient()
  return () => void queryClient.invalidateQueries({ queryKey: itemKeys.lists() })
}

// 부품 검색 모달 목록 (PO-02 · SO-05 공용). 20건씩 스크롤로 이어서
export function usePartOptions(request: Omit<PartOptionsRequest, 'page'>) {
  return useInfiniteQuery({
    queryKey: itemKeys.partOptions(request),
    queryFn: ({ pageParam, signal }) =>
      itemRepository.getPartOptions({ ...request, page: pageParam }, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
    placeholderData: keepPreviousData,
    // 현재고가 자주 바뀌므로 모달을 열 때마다 새로 받는다
    staleTime: 0,
  })
}

// SKU 하나로 부품 찾기 (SO-07 스캔). 스캔할 때마다 부르는 "동작"이라 함수를 돌려준다
export function useFindPartBySku() {
  const queryClient = useQueryClient()
  return (warehouseId: number, sku: string) => {
    const code = sku.trim().toUpperCase()
    return queryClient.fetchQuery({
      queryKey: itemKeys.partBySku(warehouseId, code),
      queryFn: ({ signal }) => itemRepository.findPartBySku(warehouseId, code, signal),
      // 현재고가 계속 바뀌므로 매번 새로 받는다
      staleTime: 0,
    })
  }
}
