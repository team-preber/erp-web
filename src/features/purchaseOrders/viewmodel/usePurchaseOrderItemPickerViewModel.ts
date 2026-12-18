import { useState } from 'react'
import { useChildCategories, useRootCategories } from '@/features/items/model/itemQueries'
import {
  PURCHASE_ORDER_ITEM_OPTION_PAGE_SIZE,
  PURCHASE_ORDER_ITEM_OPTION_SORT,
  PURCHASE_ORDER_KEYWORD_MAX_LENGTH,
} from '@/features/purchaseOrders/model/purchaseOrder.constants'
import type { PurchaseOrderItemOption } from '@/features/purchaseOrders/model/purchaseOrder.types'
import { usePurchaseOrderItemOptions } from '@/features/purchaseOrders/model/purchaseOrderQueries'
import { isApiError } from '@/shared/api/apiError'
import { formatNumber, formatWon } from '@/shared/lib/format/number'

export type PurchaseOrderPickerMode = 'multi' | 'single'

export type PurchaseOrderPickerRow = {
  itemId: number
  sku: string
  name: string
  categoryText: string
  unit: string
  stockText: string
  isShortage: boolean
  priceText: string
  // 이미 품목에 있는 부품은 고를 수 없다
  isAdded: boolean
  isSelected: boolean
}

type UsePurchaseOrderItemPickerViewModelParams = {
  warehouseId: number
  // multi: 여러 개 추가, single: 한 줄의 부품 변경
  mode: PurchaseOrderPickerMode
  excludeItemIds: readonly number[]
  onPick: (options: PurchaseOrderItemOption[]) => void
  onClose: () => void
}

const ALL = ''

export function usePurchaseOrderItemPickerViewModel({
  warehouseId,
  mode,
  excludeItemIds,
  onPick,
  onClose,
}: UsePurchaseOrderItemPickerViewModelParams) {
  // 1. 훅
  const [keywordDraft, setKeywordDraft] = useState('')
  const [keyword, setKeyword] = useState('')
  const [rootCategory, setRootCategory] = useState(ALL)
  const [childCategory, setChildCategory] = useState(ALL)
  const [isShortageOnly, setIsShortageOnly] = useState(false)
  const [sort, setSort] = useState<string>(PURCHASE_ORDER_ITEM_OPTION_SORT.SHORTAGE_FIRST)
  // 고른 순서대로 품목에 추가한다
  const [selected, setSelected] = useState<PurchaseOrderItemOption[]>([])

  const rootCategoryId = rootCategory === ALL ? undefined : Number(rootCategory)
  const rootCategories = useRootCategories()
  const childCategories = useChildCategories(rootCategoryId ?? null)
  const optionList = usePurchaseOrderItemOptions({
    warehouseId,
    keyword: keyword || undefined,
    rootCategoryId,
    categoryId: childCategory === ALL ? undefined : Number(childCategory),
    shortageOnly: isShortageOnly || undefined,
    sort,
    size: PURCHASE_ORDER_ITEM_OPTION_PAGE_SIZE,
  })

  // 2. 계산값
  const pages = optionList.data?.pages ?? []
  const firstPage = pages[0]
  const options = pages.flatMap((page) => page.options)
  const isMulti = mode === 'multi'
  const selectedIds = selected.map((option) => option.itemId)
  const hasChildren = (childCategories.data ?? []).length > 0
  const isShortageFirst = sort === PURCHASE_ORDER_ITEM_OPTION_SORT.SHORTAGE_FIRST

  // 3. 동작
  const toggle = (option: PurchaseOrderItemOption) => {
    if (excludeItemIds.includes(option.itemId)) return
    const isOn = selectedIds.includes(option.itemId)
    if (!isMulti) {
      setSelected([option])
      return
    }
    setSelected(
      isOn ? selected.filter((item) => item.itemId !== option.itemId) : [...selected, option],
    )
  }

  return {
    isMulti,
    title: '부품 검색',

    // 검색 (검색 버튼,Enter로 적용)
    keywordDraft,
    keywordMaxLength: PURCHASE_ORDER_KEYWORD_MAX_LENGTH,
    changeKeywordDraft: setKeywordDraft,
    search: () => setKeyword(keywordDraft.trim()),

    // 분류 (중분류는 대분류를 고른 뒤)
    rootCategory,
    rootCategoryOptions: [
      { value: ALL, label: '대분류 전체' },
      ...(rootCategories.data ?? []).map((category) => ({
        value: String(category.id),
        label: category.name,
      })),
    ],
    changeRootCategory: (next: string) => {
      setRootCategory(next)
      setChildCategory(ALL)
    },
    childCategory,
    childCategoryOptions: [
      { value: ALL, label: rootCategoryId === undefined ? '중분류' : '중분류 전체' },
      ...(childCategories.data ?? []).map((category) => ({
        value: String(category.id),
        label: category.name,
      })),
    ],
    isChildCategoryDisabled: rootCategoryId === undefined || !hasChildren,
    changeChildCategory: setChildCategory,

    // 부족 재고만, 정렬
    totalCountText: formatNumber(firstPage?.totalElements ?? 0),
    shortageCountText: formatNumber(firstPage?.shortageCount ?? 0),
    isShortageOnly,
    toggleShortageOnly: () => setIsShortageOnly(!isShortageOnly),
    sortLabel: isShortageFirst ? '부족 순' : '많은 순',
    sortAria: isShortageFirst ? ('ascending' as const) : ('descending' as const),
    toggleSort: () =>
      setSort(
        isShortageFirst
          ? PURCHASE_ORDER_ITEM_OPTION_SORT.PLENTY_FIRST
          : PURCHASE_ORDER_ITEM_OPTION_SORT.SHORTAGE_FIRST,
      ),

    // 목록
    rows: options.map((option): PurchaseOrderPickerRow => ({
      itemId: option.itemId,
      sku: option.sku,
      name: option.name,
      categoryText: option.categoryText,
      unit: option.unit,
      stockText: `${formatNumber(option.currentQuantity)} / ${formatNumber(option.safetyQuantity)}`,
      isShortage: option.isShortage,
      priceText: formatWon(option.unitPrice),
      isAdded: excludeItemIds.includes(option.itemId),
      isSelected: selectedIds.includes(option.itemId),
    })),
    toggleRow: (itemId: number) => {
      const option = options.find((candidate) => candidate.itemId === itemId)
      if (option) toggle(option)
    },
    isLoading: optionList.isPending,
    isError: optionList.isError,
    errorMessage: isApiError(optionList.error)
      ? optionList.error.message
      : '부품 목록을 불러오지 못했습니다.',
    retry: () => void optionList.refetch(),
    isEmpty: !optionList.isPending && !optionList.isError && options.length === 0,
    hasNextPage: optionList.hasNextPage,
    isFetchingNextPage: optionList.isFetchingNextPage,
    loadNextPage: () => {
      if (optionList.hasNextPage && !optionList.isFetchingNextPage) void optionList.fetchNextPage()
    },

    // 선택
    selectedCount: selected.length,
    confirmLabel: isMulti ? (selected.length ? `${selected.length}개 추가` : '추가') : '선택',
    isConfirmDisabled: selected.length === 0,
    confirm: () => {
      if (selected.length > 0) onPick(selected)
    },
    close: onClose,
  }
}
