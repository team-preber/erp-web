import { useEffect, useState } from 'react'
import {
  ITEM_DEFAULT_SORT,
  ITEM_LIST_DEFAULT_PARAMS,
  ITEM_SORT_DROPDOWN_FIELDS,
  ITEM_SORT_FIELD,
  ITEM_SORT_FIELD_LABEL,
  ITEM_STATUS_FILTER,
  ITEM_STATUS_FILTER_OPTIONS,
  itemStatusChangedText,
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
import { toListPageSize } from '@/shared/constants/pagination'
import { useListParams } from '@/shared/hooks/useListParams'
import { formatDate } from '@/shared/lib/format/date'
import { formatNumber } from '@/shared/lib/format/number'
import { toast } from '@/shared/ui'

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

function toRow(item: Item): ItemListRow {
  return {
    id: item.id,
    sku: item.sku,
    name: item.name,
    categoryText: item.categoryPath.join(' › '),
    unit: item.unit,
    safetyQuantityText: formatNumber(item.safetyQuantity),
    unitPriceText: formatNumber(item.unitPrice),
    isActive: item.isActive,
    statusLabel: item.isActive ? '활성' : '비활성',
    updatedText: formatDate(item.updatedAt),
  }
}

export function useItemListViewModel() {
  // 1. 훅
  const { params, setParams, resetParams } = useListParams(ITEM_LIST_DEFAULT_PARAMS)
  const status = isStatusFilter(params.status) ? params.status : ITEM_STATUS_FILTER.ALL
  const size = toListPageSize(params.size)
  // 검색 버튼을 누르기 전까지는 입력 중인 값만 바뀐다
  const [draft, setDraft] = useState<ItemFilterDraft>({
    q: params.q,
    category: params.category,
    subCategory: params.subCategory,
    status,
  })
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
    size,
  }
  const itemList = useItemList(request)
  const rootCategories = useRootCategories()
  const draftRoot = rootCategories.data?.find((category) => String(category.id) === draft.category)
  const childCategories = useChildCategories(draftRoot?.hasChildren ? draftRoot.id : null)
  const changeStatus = useChangeItemStatus()
  const canWrite = usePermission('item.write')

  // 2. 계산값
  // 조회 조건, 페이지가 바뀌면 표를 새로 그려 스크롤을 맨 위로 되돌린다
  const listKey = JSON.stringify(request)
  const items = itemList.data?.items ?? []
  const totalElements = itemList.data?.totalElements ?? 0
  const totalPages = itemList.data?.totalPages ?? 0
  const rows = items.map(toRow)
  const currentPage = Math.min(params.page, Math.max(totalPages, 1))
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
    isSearching: itemList.isFetching,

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
    isError: itemList.isError,
    errorMessage: isApiError(itemList.error)
      ? itemList.error.message
      : '부품 목록을 불러오지 못했습니다.',
    retry: () => void itemList.refetch(),
    isEmpty,
    goToPage: (page: number) => setParams({ page }),
    pageSize: size,
    // 페이지 크기를 바꾸면 1페이지부터
    changePageSize: (nextSize: number) => setParams({ size: nextSize, page: 1 }),
    openDetail: (itemId: number) => setFormTarget({ mode: 'view', itemId }),

    // 활성 상태 변경 (⋮ 메뉴 → 확인 다이얼로그)
    openStatusChange: (itemId: number) =>
      setStatusTarget(items.find((item) => item.id === itemId) ?? null),
    statusTarget,
    isChangingStatus: changeStatus.isPending,
    closeStatusChange: () => setStatusTarget(null),
    confirmStatusChange: () => {
      if (!statusTarget) return
      changeStatus.mutate(
        { itemId: statusTarget.id, isActive: !statusTarget.isActive },
        {
          onSuccess: (updated) => toast.success(itemStatusChangedText(updated)),
          // 실패하면 행은 그대로 두고 서버 메시지만 알린다
          onError: (error) =>
            toast.error(isApiError(error) ? error.message : '상태를 바꾸지 못했습니다'),
          onSettled: () => setStatusTarget(null),
        },
      )
    },
  }
}
