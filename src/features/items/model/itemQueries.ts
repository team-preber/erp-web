import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query'
import type { Item, ItemListRequest, ItemPage } from '@/features/items/model/item.types'
import { itemKeys } from '@/features/items/model/itemKeys'
import { itemRepository } from '@/features/items/model/itemRepository'

// 분류는 거의 바뀌지 않아 한 번 받으면 오래 재사용한다
const CATEGORY_STALE_TIME = 10 * 60 * 1000

// 부품목록. 페이지 번호 이동 + 스크롤 이어 보기
export function useItemList(request: ItemListRequest) {
  return useInfiniteQuery({
    queryKey: itemKeys.list(request),
    queryFn: ({ pageParam, signal }) =>
      itemRepository.getList({ ...request, page: pageParam }, signal),
    initialPageParam: request.page,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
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

function replaceItemInPages(
  data: InfiniteData<ItemPage, number> | undefined,
  updated: Item,
): InfiniteData<ItemPage, number> | undefined {
  if (!data) return data
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items.map((item) => (item.id === updated.id ? updated : item)),
    })),
  }
}

// 부품 활성 상태 변경
export function useChangeItemStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, isActive }: { itemId: number; isActive: boolean }) =>
      itemRepository.changeStatus(itemId, { active: isActive }),
    onSuccess: (updated) => {
      // 해당 행만 갱신하고 재조회하지 않는다 (스크롤 위치 유지)
      queryClient.setQueriesData<InfiniteData<ItemPage, number>>(
        { queryKey: itemKeys.lists() },
        (data) => replaceItemInPages(data, updated),
      )
      queryClient.setQueryData(itemKeys.detail(updated.id), updated)
      // 다른 조건의 목록(예: 상태 필터)은 다음에 볼 때 새로 받도록 표시만 한다
      void queryClient.invalidateQueries({ queryKey: itemKeys.lists(), refetchType: 'none' })
    },
  })
}
