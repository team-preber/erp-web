import { useEffect, useState } from 'react'
import {
  ITEM_DEFAULT_SORT,
  ITEM_LIST_DEFAULT_PARAMS,
  ITEM_PAGE_SIZE,
  ITEM_SORT_DROPDOWN_FIELDS,
  ITEM_SORT_FIELD,
  ITEM_SORT_FIELD_LABEL,
  ITEM_STATUS_FILTER,
  ITEM_STATUS_FILTER_OPTIONS,
  type ItemSortField,
  type ItemStatusFilter,
  type SortDirection,
} from '@/features/items/model/item.constants'
import type { Item, ItemListRequest } from '@/features/items/model/item.types'
import {
  useChangeItemStatus,
  useChildCategories,
  useItemList,
  useRootCategories,
} from '@/features/items/model/itemQueries'
import type { ItemFormTarget } from '@/features/items/viewmodel/useItemFormViewModel'
import { isApiError } from '@/shared/api/apiError'
import { usePermission } from '@/shared/auth/usePermission'
import { useListParams } from '@/shared/hooks/useListParams'
import { formatDate } from '@/shared/lib/format/date'
import { formatNumber } from '@/shared/lib/format/number'

export type ItemFilterDraft = {
  q: string
  category: string
  subCategory: string
  status: ItemStatusFilter
}

export type ItemListRow = {
  id: number
  sku: string
  name: string
  categoryText: string
  unit: string
  safetyQuantityText: string
  unitPriceText: string
  isActive: boolean
  statusLabel: string
  updatedText: string
  pageNumber: number
}

const SORT_DIRECTION_LABEL: Record<SortDirection, string> = { asc: '오름차순', desc: '내림차순' }

function isStatusFilter(value: string): value is ItemStatusFilter {
  return Object.values(ITEM_STATUS_FILTER).some((status) => status === value)
}

function isSortField(value: string): value is ItemSortField {
  return Object.values(ITEM_SORT_FIELD).some((field) => field === value)
}

function parseSort(sort: string): { field: ItemSortField; direction: SortDirection } {
  const [field = '', direction = ''] = sort.split(',')
  if (!isSortField(field) || (direction !== 'asc' && direction !== 'desc')) {
    return { field: ITEM_SORT_FIELD.NAME, direction: 'asc' }
  }
  return { field, direction }
}

function toActiveFilter(status: ItemStatusFilter): boolean | undefined {
  if (status === ITEM_STATUS_FILTER.ACTIVE) return true
  if (status === ITEM_STATUS_FILTER.INACTIVE) return false
  return undefined
}

function toRow(item: Item, pageNumber: number): ItemListRow {
  return {
    id: item.id,
    sku: item.sku,
    name: item.name,
    categoryText: item.categoryPath.join(' › '),
    unit: item.unit,
    safetyQuantityText: formatNumber(item.defaultSafetyQuantity),
    unitPriceText: formatNumber(item.unitPrice),
    isActive: item.isActive,
    statusLabel: item.isActive ? '활성' : '비활성',
    updatedText: formatDate(item.updatedAt),
    pageNumber,
  }
}

export function useItemListViewModel() {
  // 1. 훅
  const { params, setParams, resetParams } = useListParams(ITEM_LIST_DEFAULT_PARAMS)
  const status = isStatusFilter(params.status) ? params.status : ITEM_STATUS_FILTER.ALL
  // 검색 버튼을 누르기 전까지는 입력 중인 값만 바뀐다
  const [draft, setDraft] = useState<ItemFilterDraft>({
    q: params.q,
    category: params.category,
    subCategory: params.subCategory,
    status,
  })
  // 스크롤로 바뀌는 현재 페이지 표시. 조회 조건이 바뀌면 시작 페이지로 돌아가도록 조건과 함께 기억한다
  const [scrolledPage, setScrolledPage] = useState<{ listKey: string; page: number } | null>(null)
  const [statusTarget, setStatusTarget] = useState<Item | null>(null)
  // 모달 안에서 편집 모드로 바뀐다
  const [formTarget, setFormTarget] = useState<ItemFormTarget | null>(null)

  const appliedCategoryId = Number(params.subCategory || params.category) || undefined
  const request: ItemListRequest = {
    keyword: params.q.trim() || undefined,
    categoryId: appliedCategoryId,
    active: toActiveFilter(status),
    sort: params.sort,
    page: params.page - 1,
    size: ITEM_PAGE_SIZE,
  }
  const itemList = useItemList(request)
  const rootCategories = useRootCategories()
  const draftRoot = rootCategories.data?.find((category) => String(category.id) === draft.category)
  const childCategories = useChildCategories(draftRoot?.hasChildren ? draftRoot.id : null)
  const changeStatus = useChangeItemStatus()
  const canWrite = usePermission('item.write')

  // 2. 계산값
  const listKey = JSON.stringify(request)
  const firstPage = itemList.data?.pages[0]
  const totalElements = firstPage?.totalElements ?? 0
  const totalPages = firstPage?.totalPages ?? 0
  const rows = (itemList.data?.pages ?? []).flatMap((page) =>
    page.items.map((item) => toRow(item, page.page + 1)),
  )
  const itemsById = new Map(
    (itemList.data?.pages ?? []).flatMap((page) => page.items).map((item) => [item.id, item]),
  )
  const currentPage =
    scrolledPage?.listKey === listKey
      ? scrolledPage.page
      : Math.min(params.page, Math.max(totalPages, 1))
  const sort = parseSort(params.sort)
  const sortValue = `${sort.field},${sort.direction}`
  const dropdownOptions = ITEM_SORT_DROPDOWN_FIELDS.flatMap((field) =>
    (['asc', 'desc'] as const).map((direction) => ({
      value: `${field},${direction}`,
      label: `${ITEM_SORT_FIELD_LABEL[field]} ${SORT_DIRECTION_LABEL[direction]}`,
    })),
  )
  // 헤더로 드롭다운에 없는 컬럼을 정렬하면 그 컬럼명을 드롭다운에 보여준다
  const sortOptions = dropdownOptions.some((option) => option.value === sortValue)
    ? dropdownOptions
    : [
        ...dropdownOptions,
        {
          value: sortValue,
          label: `${ITEM_SORT_FIELD_LABEL[sort.field]} ${SORT_DIRECTION_LABEL[sort.direction]}`,
        },
      ]
  const isOutOfRange = !itemList.isPending && totalPages > 0 && params.page > totalPages
  const isEmpty = !itemList.isPending && !itemList.isError && totalElements === 0

  // 범위 밖 페이지는 서버가 빈 목록을 주므로 마지막 페이지로 보정한다
  useEffect(() => {
    if (isOutOfRange) setParams({ page: totalPages })
  }, [isOutOfRange, totalPages, setParams])

  // 3. 동작
  const applySearch = (nextDraft: ItemFilterDraft) =>
    setParams({
      q: nextDraft.q.trim(),
      category: nextDraft.category,
      subCategory: nextDraft.subCategory,
      status: nextDraft.status,
      page: 1,
    })

  return {
    // 상단
    canWrite,
    isReadOnly: !canWrite,
    openCreate: () => setFormTarget({ mode: 'create' }),
    formTarget,
    closeForm: () => setFormTarget(null),
    // 등록 성공: 목록 1페이지부터 다시 본다
    showFirstPage: () => setParams({ page: 1 }),

    // 검색 · 필터
    draft,
    changeDraftKeyword: (q: string) => setDraft((prev) => ({ ...prev, q })),
    // 대분류를 바꾸면 중분류는 전체로 되돌린다
    changeDraftCategory: (category: string) =>
      setDraft((prev) => ({ ...prev, category, subCategory: '' })),
    changeDraftSubCategory: (subCategory: string) => setDraft((prev) => ({ ...prev, subCategory })),
    changeDraftStatus: (nextStatus: ItemStatusFilter) =>
      setDraft((prev) => ({ ...prev, status: nextStatus })),
    categoryOptions: [
      { value: '', label: '대분류 전체' },
      ...(rootCategories.data ?? []).map((category) => ({
        value: String(category.id),
        label: category.name,
      })),
    ],
    subCategoryOptions: [
      { value: '', label: draft.category ? '중분류 전체' : '중분류' },
      ...(childCategories.data ?? []).map((category) => ({
        value: String(category.id),
        label: category.name,
      })),
    ],
    // 분류 목록을 못 받아도 나머지 조건으로는 조회할 수 있게 분류 필터만 막는다
    isCategoryDisabled: rootCategories.isError,
    isSubCategoryDisabled: !draftRoot?.hasChildren,
    subCategoryHint: draft.category ? '' : '대분류를 먼저 선택하세요',
    statusOptions: ITEM_STATUS_FILTER_OPTIONS,
    search: () => applySearch(draft),
    reset: () => {
      setDraft({ q: '', category: '', subCategory: '', status: ITEM_STATUS_FILTER.ALL })
      resetParams()
    },
    isSearching: itemList.isFetching && !itemList.isFetchingNextPage,

    // 정렬 (드롭다운,컬럼 헤더가 같은 값을 공유, 바꾸면 즉시 1페이지부터)
    sortField: sort.field,
    sortDirection: sort.direction,
    sortValue,
    sortOptions,
    selectSort: (value: string) => setParams({ sort: value, page: 1 }),
    toggleSort: (field: ItemSortField) => {
      const direction = sort.field === field && sort.direction === 'asc' ? 'desc' : 'asc'
      setParams({
        sort:
          field === ITEM_SORT_FIELD.NAME && direction === 'asc'
            ? ITEM_DEFAULT_SORT
            : `${field},${direction}`,
        page: 1,
      })
    },

    // 목록
    listKey,
    rows,
    totalElements,
    totalPages,
    currentPage,
    isLoading: itemList.isPending,
    isError: itemList.isError && !itemList.isFetchNextPageError,
    errorMessage: isApiError(itemList.error)
      ? itemList.error.message
      : '부품 목록을 불러오지 못했습니다.',
    retry: () => void itemList.refetch(),
    isEmpty,
    hasNextPage: itemList.hasNextPage,
    isFetchingNextPage: itemList.isFetchingNextPage,
    isNextPageError: itemList.isFetchNextPageError,
    loadNextPage: () => {
      if (itemList.hasNextPage && !itemList.isFetchingNextPage) void itemList.fetchNextPage()
    },
    changeVisiblePage: (page: number) => setScrolledPage({ listKey, page }),
    goToPage: (page: number) => setParams({ page }),
    openDetail: (itemId: number) => setFormTarget({ mode: 'view', itemId }),

    // 활성 상태 변경 (⋮ 메뉴 → 확인 다이얼로그)
    openStatusChange: (itemId: number) => setStatusTarget(itemsById.get(itemId) ?? null),
    statusTarget,
    isChangingStatus: changeStatus.isPending,
    closeStatusChange: () => setStatusTarget(null),
    confirmStatusChange: () => {
      if (!statusTarget) return
      changeStatus.mutate(
        { itemId: statusTarget.id, isActive: !statusTarget.isActive },
        {
          // TODO(윤서): shared/ui Toast가 생기면 "부품을 비활성화했습니다 / 활성화했습니다" 토스트
          // 실패 토스트는 MutationCache 공통 처리(TODO 지석)에 맡기고, 행은 그대로 둔다
          onSettled: () => setStatusTarget(null),
        },
      )
    },
  }
}
