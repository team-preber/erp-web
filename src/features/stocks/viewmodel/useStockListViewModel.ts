import { useEffect, useState } from 'react'
import {
  STOCK_DEFAULT_SORT,
  STOCK_LIST_DEFAULT_PARAMS,
  STOCK_PAGE_SIZE,
  STOCK_SORT_CUSTOM,
  STOCK_SORT_CUSTOM_OPTION,
  STOCK_SORT_FIELD,
  STOCK_SORT_OPTIONS,
  STOCK_STATUS,
  STOCK_STATUS_FILTER,
  STOCK_STATUS_FILTER_OPTIONS,
  STOCK_STATUS_LABEL,
  type SortDirection,
  type StockSortField,
  type StockStatus,
  type StockStatusFilter,
} from '@/features/stocks/model/stock.constants'
import type { Stock, StockListRequest } from '@/features/stocks/model/stock.types'
import { useStockList, useStockOverview } from '@/features/stocks/model/stockQueries'
import type { StockAdjustTarget } from '@/features/stocks/viewmodel/useStockAdjustModalViewModel'
import {
  WAREHOUSE_TYPE,
  WAREHOUSE_TYPE_LABEL,
} from '@/features/warehouses/model/warehouse.constants'
import type { Warehouse } from '@/features/warehouses/model/warehouse.types'
import { useActiveWarehouses, useMyWarehouse } from '@/features/warehouses/model/warehouseQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { isBranchRole } from '@/shared/auth/permissions'
import { usePermission } from '@/shared/auth/usePermission'
import { useListParams } from '@/shared/hooks/useListParams'
import { formatDate } from '@/shared/lib/format/date'
import { formatNumber } from '@/shared/lib/format/number'
import type { SearchSelectOption } from '@/shared/ui'

export type StockListRow = {
  id: number
  itemId: number
  itemSku: string
  itemName: string
  warehouseId: number
  warehouseName: string
  quantityText: string
  safetyText: string
  status: StockStatus
  statusLabel: string
  // 부족,없음은 현재고를 빨간색으로
  isShort: boolean
  lastAdjustedText: string
}

export type StockKpiCard = {
  key: string
  label: string
  valueText: string
  sub: string
  // 누르면 상태 필터를 켜고 끄는 카드 (부족,없음)
  filterStatus: StockStatus | null
  isPressed: boolean
  tone: 'default' | 'warning' | 'danger'
}

// 권역/지점 전체
const ALL_WAREHOUSES = ''

function isStatusFilter(value: string): value is StockStatusFilter {
  return Object.values(STOCK_STATUS_FILTER).some((status) => status === value)
}

function isSortField(value: string): value is StockSortField {
  return Object.values(STOCK_SORT_FIELD).some((field) => field === value)
}

// 열 제목 정렬 상태. 드롭다운의 부족 우선(shortagePriority)은 열 제목이 아니라 null
function parseColumnSort(sort: string): { field: StockSortField; direction: SortDirection } | null {
  const [field = '', direction = ''] = sort.split(',')
  if (!isSortField(field) || (direction !== 'asc' && direction !== 'desc')) return null
  return { field, direction }
}

// 드롭다운 3종 + 열 제목 7종 외의 값은 기본 정렬로
function isAllowedSort(sort: string): boolean {
  return (
    STOCK_SORT_OPTIONS.some((option) => option.value === sort) || parseColumnSort(sort) !== null
  )
}

function toRow(stock: Stock): StockListRow {
  return {
    id: stock.id,
    itemId: stock.itemId,
    itemSku: stock.itemSku,
    itemName: stock.itemName,
    warehouseId: stock.warehouseId,
    warehouseName: stock.warehouseName,
    quantityText: formatNumber(stock.currentQuantity),
    safetyText: formatNumber(stock.safetyQuantity),
    status: stock.status,
    statusLabel: STOCK_STATUS_LABEL[stock.status],
    isShort: stock.status === STOCK_STATUS.LOW || stock.status === STOCK_STATUS.OUT_OF_STOCK,
    lastAdjustedText: stock.lastAdjustedAt ? formatDate(stock.lastAdjustedAt) : '—',
  }
}

// 창고 선택지: 전체 + 권역 묶음 + 지점 묶음 (묶음 순서는 처음 나온 순서라 권역을 앞으로)
function toWarehouseOptions(warehouses: readonly Warehouse[]): SearchSelectOption[] {
  const hqFirst = [
    ...warehouses.filter((warehouse) => warehouse.type === WAREHOUSE_TYPE.HQ),
    ...warehouses.filter((warehouse) => warehouse.type !== WAREHOUSE_TYPE.HQ),
  ]
  return [
    { value: ALL_WAREHOUSES, label: '권역/지점 전체' },
    ...hqFirst.map((warehouse) => ({
      value: String(warehouse.id),
      label: warehouse.name,
      group: WAREHOUSE_TYPE_LABEL[warehouse.type],
    })),
  ]
}

export function useStockListViewModel() {
  // 1. 훅
  const { params, setParams, resetParams } = useListParams(STOCK_LIST_DEFAULT_PARAMS)
  const user = useAuthStore((state) => state.user)
  const isBranch = user !== null && isBranchRole(user.role)
  // 검색어는 검색 버튼(Enter)을 누르기 전까지 입력 중인 값만 바뀐다
  const [keywordDraft, setKeywordDraft] = useState(params.q)
  // 사용자가 누른 행. 없거나 현재 페이지에 없으면 첫 행을 보여 준다
  const [pickedStockId, setPickedStockId] = useState<number | null>(null)
  // 재고 조정 모달 대상 (선택한 행의 부품,창고)
  const [adjustTarget, setAdjustTarget] = useState<StockAdjustTarget | null>(null)
  const canAdjust = usePermission('inventory.adjust')

  // 본사 역할은 활성 창고 전체, 지점 역할은 내 소속 창고만 선택지로
  const activeWarehouses = useActiveWarehouses(user !== null && !isBranch)
  const myWarehouse = useMyWarehouse(isBranch)
  const warehouseQuery = isBranch ? myWarehouse : activeWarehouses
  const warehouseList: Warehouse[] = isBranch
    ? myWarehouse.data
      ? [myWarehouse.data]
      : []
    : (activeWarehouses.data ?? [])

  const status = isStatusFilter(params.status) ? params.status : STOCK_STATUS_FILTER.ALL
  const sort = isAllowedSort(params.sort) ? params.sort : STOCK_DEFAULT_SORT
  const warehouseId = /^\d+$/.test(params.warehouse) ? Number(params.warehouse) : undefined

  const request: StockListRequest = {
    keyword: params.q.trim() || undefined,
    warehouseIds: warehouseId,
    status: status === STOCK_STATUS_FILTER.ALL ? undefined : status,
    sort,
    page: params.page - 1,
    size: STOCK_PAGE_SIZE,
  }
  const stockList = useStockList(request)
  const overview = useStockOverview()

  // 2. 계산값
  const totalElements = stockList.data?.totalElements ?? 0
  const totalPages = stockList.data?.totalPages ?? 0
  const rows = (stockList.data?.stocks ?? []).map(toRow)
  const currentPage = Math.min(params.page, Math.max(totalPages, 1))
  const isOutOfRange = !stockList.isPending && totalPages > 0 && params.page > totalPages
  const isEmpty = !stockList.isPending && !stockList.isError && totalElements === 0
  const selectedRow = rows.find((row) => row.id === pickedStockId) ?? rows[0] ?? null
  const rangeStart = (currentPage - 1) * STOCK_PAGE_SIZE + 1
  const rangeText =
    totalElements > 0
      ? `${formatNumber(rangeStart)}–${formatNumber(Math.min(currentPage * STOCK_PAGE_SIZE, totalElements))}`
      : '0'

  const columnSort = parseColumnSort(sort)
  const isPresetSort = STOCK_SORT_OPTIONS.some((option) => option.value === sort)
  const sortOptions = isPresetSort
    ? STOCK_SORT_OPTIONS
    : [...STOCK_SORT_OPTIONS, STOCK_SORT_CUSTOM_OPTION]

  const kpiValue = (value: number | undefined) =>
    overview.data && value !== undefined ? formatNumber(value) : '-'
  const kpiCards: StockKpiCard[] = [
    {
      key: 'sku',
      label: '총 SKU',
      valueText: kpiValue(overview.data?.totalSkuCount),
      sub: '조회 범위 내 활성 부품',
      filterStatus: null,
      isPressed: false,
      tone: 'default',
    },
    {
      key: 'low',
      label: '부족 재고',
      valueText: kpiValue(overview.data?.lowStockCount),
      sub: '안전재고 미만',
      filterStatus: STOCK_STATUS.LOW,
      isPressed: status === STOCK_STATUS.LOW,
      tone: overview.data?.lowStockCount ? 'warning' : 'default',
    },
    {
      key: 'out',
      label: '재고 없음',
      valueText: kpiValue(overview.data?.outOfStockCount),
      sub: '현재고 = 0',
      filterStatus: STOCK_STATUS.OUT_OF_STOCK,
      isPressed: status === STOCK_STATUS.OUT_OF_STOCK,
      tone: overview.data?.outOfStockCount ? 'danger' : 'default',
    },
    {
      key: 'adjust',
      label: '최근 7일 조정',
      valueText: kpiValue(overview.data?.recentAdjustmentCount),
      sub: '재고 조정 이력',
      filterStatus: null,
      isPressed: false,
      tone: 'default',
    },
  ]

  // 범위 밖 페이지는 서버가 빈 목록을 주므로 마지막 페이지로 보정
  useEffect(() => {
    if (isOutOfRange) setParams({ page: totalPages })
  }, [isOutOfRange, totalPages, setParams])

  // 3. 동작
  const changeStatus = (nextStatus: StockStatusFilter) => setParams({ status: nextStatus, page: 1 })

  return {
    // 상단: 지점은 자기 지점 이름
    scopeLabel: isBranch ? `데이터 범위: ${user?.tenancy.name ?? ''}` : '데이터 범위: 전사',

    // KPI (부족,없음 카드는 상태 필터 토글)
    kpiCards,
    isKpiError: overview.isError,
    toggleKpiFilter: (filterStatus: StockStatus) =>
      changeStatus(status === filterStatus ? STOCK_STATUS_FILTER.ALL : filterStatus),

    // 검색, 필터 (창고,상태,정렬은 고르면 바로, 검색어는 검색 버튼 or Enter)
    keywordDraft,
    changeKeywordDraft: setKeywordDraft,
    search: () => setParams({ q: keywordDraft.trim(), page: 1 }),
    warehouse: warehouseId === undefined ? ALL_WAREHOUSES : String(warehouseId),
    warehouseOptions: toWarehouseOptions(warehouseList),
    warehouseNote: isBranch ? '자기 지점 창고만 표시됩니다' : '비활성 창고는 표시되지 않습니다',
    isWarehouseLoading: warehouseQuery.isPending && warehouseQuery.fetchStatus !== 'idle',
    isWarehouseError: warehouseQuery.isError,
    changeWarehouse: (nextWarehouse: string) => setParams({ warehouse: nextWarehouse, page: 1 }),
    status,
    statusOptions: STOCK_STATUS_FILTER_OPTIONS,
    changeStatus,
    sortValue: isPresetSort ? sort : STOCK_SORT_CUSTOM,
    sortOptions,
    changeSortOption: (nextSort: string) => {
      if (nextSort !== STOCK_SORT_CUSTOM) setParams({ sort: nextSort, page: 1 })
    },
    // 처음 상태로
    reset: () => {
      setKeywordDraft('')
      resetParams()
    },
    isSearching: stockList.isFetching,

    // 열 제목 정렬: 오름차순 → 내림차순 → 해제(부품명 오름차순)
    sortField: columnSort?.field ?? null,
    sortDirection: columnSort?.direction ?? 'asc',
    toggleSort: (field: StockSortField) => {
      const isSame = columnSort?.field === field
      const nextSort = !isSame
        ? `${field},asc`
        : columnSort.direction === 'asc'
          ? `${field},desc`
          : STOCK_DEFAULT_SORT
      setParams({ sort: nextSort, page: 1 })
    },

    // 목록
    rows,
    totalText: formatNumber(totalElements),
    rangeText,
    totalPages,
    currentPage,
    isLoading: stockList.isPending,
    isError: stockList.isError,
    errorMessage: isApiError(stockList.error)
      ? stockList.error.message
      : '재고 목록을 불러오지 못했습니다.',
    retry: () => void stockList.refetch(),
    isEmpty,
    goToPage: (page: number) => setParams({ page }),

    // 행 선택 → 오른쪽 상세
    selectedStockId: selectedRow?.id ?? null,
    selectedItemId: selectedRow?.itemId ?? null,
    selectRow: setPickedStockId,

    // 재고 조정 (상세 패널 버튼으로만 연다)
    canAdjust,
    adjustTarget,
    openAdjust: () => {
      if (!selectedRow) return
      setAdjustTarget({
        itemId: selectedRow.itemId,
        itemSku: selectedRow.itemSku,
        itemName: selectedRow.itemName,
        warehouseId: selectedRow.warehouseId,
        warehouseName: selectedRow.warehouseName,
      })
    },
    closeAdjust: () => setAdjustTarget(null),
  }
}
