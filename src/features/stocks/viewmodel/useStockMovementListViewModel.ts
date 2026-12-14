import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import {
  STOCK_MOVEMENT_TYPE_LABEL,
  type SortDirection,
  type StockMovementType,
} from '@/features/stocks/model/stock.constants'
import {
  STOCK_MOVEMENT_DEFAULT_DAYS,
  STOCK_MOVEMENT_DEFAULT_PAGE_SIZE,
  STOCK_MOVEMENT_DEFAULT_SORT,
  STOCK_MOVEMENT_MAX_DAYS,
  STOCK_MOVEMENT_PAGE_SIZE_OPTIONS,
  STOCK_MOVEMENT_SORT_FIELD,
  STOCK_MOVEMENT_TYPE_FILTER,
  STOCK_MOVEMENT_TYPE_FILTER_OPTIONS,
  type StockMovementSortField,
  type StockMovementTypeFilter,
} from '@/features/stocks/model/stockMovement.constants'
import type {
  StockMovement,
  StockMovementListRequest,
} from '@/features/stocks/model/stockMovement.types'
import { useStockMovementList } from '@/features/stocks/model/stockMovementQueries'
import {
  WAREHOUSE_TYPE,
  WAREHOUSE_TYPE_LABEL,
} from '@/features/warehouses/model/warehouse.constants'
import type { Warehouse } from '@/features/warehouses/model/warehouse.types'
import { useAllWarehouses, useMyWarehouse } from '@/features/warehouses/model/warehouseQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { isBranchRole } from '@/shared/auth/permissions'
import { useListParams } from '@/shared/hooks/useListParams'
import { formatNumber } from '@/shared/lib/format/number'
import type { SearchSelectOption } from '@/shared/ui'

// 목록 한 줄: 날짜 묶음 줄 또는 이력 행
export type StockMovementListItem =
  | { kind: 'day'; key: string; dayText: string; countText: string }
  | {
      kind: 'row'
      key: string
      id: number
      timeText: string
      itemName: string
      itemSku: string
      warehouseName: string
      movementType: StockMovementType
      typeLabel: string
      quantityText: string
      isDecrease: boolean
      referenceText: string
    }

// 권역/지점 전체
const ALL_WAREHOUSES = ''
const DATE_FORMAT = 'YYYY-MM-DD'

function isTypeFilter(value: string): value is StockMovementTypeFilter {
  return Object.values(STOCK_MOVEMENT_TYPE_FILTER).some((type) => type === value)
}

function isSortField(value: string): value is StockMovementSortField {
  return Object.values(STOCK_MOVEMENT_SORT_FIELD).some((field) => field === value)
}

function parseSort(sort: string): { field: StockMovementSortField; direction: SortDirection } {
  const [field = '', direction = ''] = sort.split(',')
  if (isSortField(field) && (direction === 'asc' || direction === 'desc')) {
    return { field, direction }
  }
  return { field: STOCK_MOVEMENT_SORT_FIELD.CREATED_AT, direction: 'desc' }
}

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && dayjs(value).isValid()
}

// 오늘 포함 30일 (브라우저 시간 = KST 기준)
function defaultRange() {
  const today = dayjs()
  return {
    from: today.subtract(STOCK_MOVEMENT_DEFAULT_DAYS - 1, 'day').format(DATE_FORMAT),
    to: today.format(DATE_FORMAT),
  }
}

// 종료일 기준 365일을 넘으면 시작일을 당긴다
function clampFrom(from: string, to: string): string {
  const earliest = dayjs(to).subtract(STOCK_MOVEMENT_MAX_DAYS - 1, 'day')
  return dayjs(from).isBefore(earliest) ? earliest.format(DATE_FORMAT) : from
}

function toRow(movement: StockMovement, isGrouped: boolean): StockMovementListItem {
  const createdAt = dayjs(movement.createdAt)
  const isDecrease = movement.deltaQuantity < 0
  return {
    kind: 'row',
    key: `row-${movement.id}`,
    id: movement.id,
    // 날짜로 묶을 때는 시각만, 아니면 월-일 시:분
    timeText: isGrouped ? createdAt.format('HH:mm:ss') : createdAt.format('MM-DD HH:mm'),
    itemName: movement.itemName,
    itemSku: movement.itemSku,
    warehouseName: movement.warehouseName,
    movementType: movement.movementType,
    typeLabel: STOCK_MOVEMENT_TYPE_LABEL[movement.movementType],
    quantityText: `${isDecrease ? '−' : '+'}${formatNumber(Math.abs(movement.deltaQuantity))}`,
    isDecrease,
    referenceText: movement.referenceNumber ?? '',
  }
}

// 일시 정렬이면 날짜가 바뀔 때마다 "2026-05-29 5건" 줄을 넣는다 (건수는 서버 집계)
function toListItems(
  movements: readonly StockMovement[],
  isGrouped: boolean,
): StockMovementListItem[] {
  const items: StockMovementListItem[] = []
  let lastDay = ''
  movements.forEach((movement) => {
    const day = dayjs(movement.createdAt).format(DATE_FORMAT)
    if (isGrouped && day !== lastDay) {
      items.push({
        kind: 'day',
        key: `day-${day}`,
        dayText: day,
        countText:
          movement.dayMovementCount === null ? '' : `${formatNumber(movement.dayMovementCount)}건`,
      })
      lastDay = day
    }
    items.push(toRow(movement, isGrouped))
  })
  return items
}

// 창고 선택지: 전체 + 권역 묶음 + 지점 묶음. 비활성 창고는 묶음 안 맨 아래 회색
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
      isInactive: !warehouse.isActive,
    })),
  ]
}

export function useStockMovementListViewModel() {
  // 1. 훅
  const range = defaultRange()
  const { params, setParams, resetParams } = useListParams({
    q: '',
    // 재고 조회 상세 패널에서 들어오면 부품 id로 거른다. itemSku는 칩 표시용 (요청에는 안 보냄)
    itemId: '',
    itemSku: '',
    warehouse: ALL_WAREHOUSES,
    type: STOCK_MOVEMENT_TYPE_FILTER.ALL as string,
    from: range.from,
    to: range.to,
    sort: STOCK_MOVEMENT_DEFAULT_SORT,
    size: STOCK_MOVEMENT_DEFAULT_PAGE_SIZE,
    page: 1,
  })
  const user = useAuthStore((state) => state.user)
  const isBranch = user !== null && isBranchRole(user.role)
  const [keywordDraft, setKeywordDraft] = useState(params.q)
  // 365일을 넘겨 시작일을 자동으로 당겼을 때 안내
  const [isRangeCorrected, setIsRangeCorrected] = useState(false)
  const [detailId, setDetailId] = useState<number | null>(null)

  // 본사 역할은 비활성 포함 전체 창고, 지점 역할은 내 소속 창고만
  const allWarehouses = useAllWarehouses(user !== null && !isBranch)
  const myWarehouse = useMyWarehouse(isBranch)
  const warehouseQuery = isBranch ? myWarehouse : allWarehouses
  const warehouseList: Warehouse[] = isBranch
    ? myWarehouse.data
      ? [myWarehouse.data]
      : []
    : (allWarehouses.data ?? [])

  const type = isTypeFilter(params.type) ? params.type : STOCK_MOVEMENT_TYPE_FILTER.ALL
  const { field: sortField, direction: sortDirection } = parseSort(params.sort)
  const sort = `${sortField},${sortDirection}`
  const size = STOCK_MOVEMENT_PAGE_SIZE_OPTIONS.some(
    (option) => option.value === String(params.size),
  )
    ? params.size
    : STOCK_MOVEMENT_DEFAULT_PAGE_SIZE
  const warehouseId = /^\d+$/.test(params.warehouse) ? Number(params.warehouse) : undefined
  const itemId = /^[1-9]\d*$/.test(params.itemId) ? Number(params.itemId) : undefined
  const to = isDate(params.to) ? params.to : range.to
  const from = isDate(params.from) ? clampFrom(params.from, to) : range.from
  // 시작일이 종료일보다 늦으면 조회 x
  const isRangeReversed = dayjs(from).isAfter(dayjs(to))

  const request: StockMovementListRequest = {
    keyword: params.q.trim() || undefined,
    itemId,
    warehouseId,
    movementTypes: type === STOCK_MOVEMENT_TYPE_FILTER.ALL ? undefined : type,
    startDate: from,
    endDate: to,
    sort,
    page: params.page - 1,
    size,
  }
  const movementList = useStockMovementList(request, !isRangeReversed)

  // 2. 계산값
  const data = isRangeReversed ? undefined : movementList.data
  const totalElements = data?.totalElements ?? 0
  const totalPages = data?.totalPages ?? 0
  const currentPage = Math.min(params.page, Math.max(totalPages, 1))
  const isOutOfRange =
    !isRangeReversed && !movementList.isPending && totalPages > 0 && params.page > totalPages
  const isGrouped = sortField === STOCK_MOVEMENT_SORT_FIELD.CREATED_AT
  const isEmpty =
    !isRangeReversed && !movementList.isPending && !movementList.isError && totalElements === 0

  // 범위 밖 페이지는 서버가 빈 목록을 주므로 마지막 페이지로 보정
  useEffect(() => {
    if (isOutOfRange) setParams({ page: totalPages })
  }, [isOutOfRange, totalPages, setParams])

  // 3. 동작
  // 날짜를 바꿀 때 365일을 넘으면 종료일 기준으로 시작일을 당긴다
  const changeRange = (nextFrom: string, nextTo: string) => {
    if (!isDate(nextFrom) || !isDate(nextTo)) return
    const clamped = clampFrom(nextFrom, nextTo)
    setIsRangeCorrected(clamped !== nextFrom)
    setParams({ from: clamped, to: nextTo, page: 1 })
  }

  return {
    scopeLabel: isBranch ? `데이터 범위: ${user?.tenancy.name ?? ''}` : '데이터 범위: 전사',

    // 검색 (검색 버튼,Enter로 적용)
    keywordDraft,
    changeKeywordDraft: setKeywordDraft,
    search: () => setParams({ q: keywordDraft.trim(), page: 1 }),
    // 재고 조회에서 들어온 부품 필터 (x로 해제). 부품 코드가 없으면 대신 문구로
    itemSku: itemId === undefined ? '' : params.itemSku || '선택한 부품',
    clearItemSku: () => setParams({ itemId: '', itemSku: '', page: 1 }),

    // 창고 (하나만, 창고명 검색)
    warehouse: warehouseId === undefined ? ALL_WAREHOUSES : String(warehouseId),
    warehouseOptions: toWarehouseOptions(warehouseList),
    warehouseNote: isBranch
      ? '자기 지점 창고만 표시됩니다'
      : '비활성 창고의 지난 이력도 조회됩니다',
    isWarehouseLoading: warehouseQuery.isPending && warehouseQuery.fetchStatus !== 'idle',
    isWarehouseError: warehouseQuery.isError,
    changeWarehouse: (nextWarehouse: string) => setParams({ warehouse: nextWarehouse, page: 1 }),

    // 유형 (하나만)
    type,
    typeOptions: STOCK_MOVEMENT_TYPE_FILTER_OPTIONS,
    changeType: (nextType: StockMovementTypeFilter) => setParams({ type: nextType, page: 1 }),

    // 기간
    from,
    to,
    changeFrom: (nextFrom: string) => changeRange(nextFrom, to),
    changeTo: (nextTo: string) => changeRange(from, nextTo),
    isRangeReversed,
    rangeNotice: isRangeReversed
      ? '시작일은 종료일보다 늦을 수 없습니다. 조회가 차단되었습니다.'
      : isRangeCorrected
        ? `조회 기간은 최대 ${STOCK_MOVEMENT_MAX_DAYS}일입니다. 종료일 기준 ${STOCK_MOVEMENT_MAX_DAYS}일로 자동 보정되었습니다.`
        : '',

    // 처음 상태로 (검색어,부품 코드,창고,유형 해제, 최근 30일, 일시순, 1페이지)
    reset: () => {
      setKeywordDraft('')
      setIsRangeCorrected(false)
      resetParams()
    },
    isSearching: movementList.isFetching,

    // 목록
    periodText: `${from} ~ ${to}`,
    totalText: formatNumber(totalElements),
    items: toListItems(data?.movements ?? [], isGrouped),
    isLoading: !isRangeReversed && movementList.isPending,
    isError: !isRangeReversed && movementList.isError,
    errorMessage: isApiError(movementList.error)
      ? movementList.error.message
      : '재고 이력을 불러오지 못했습니다.',
    retry: () => void movementList.refetch(),
    isEmpty,

    // 열 제목 정렬: 같은 열을 다시 누르면 방향을 바꾼다 (일시는 내림차순부터)
    sortField,
    sortDirection,
    toggleSort: (field: StockMovementSortField) => {
      const nextDirection =
        field === sortField
          ? sortDirection === 'asc'
            ? 'desc'
            : 'asc'
          : field === STOCK_MOVEMENT_SORT_FIELD.CREATED_AT
            ? 'desc'
            : 'asc'
      setParams({ sort: `${field},${nextDirection}`, page: 1 })
    },

    // 페이지
    pageSize: String(size),
    pageSizeOptions: STOCK_MOVEMENT_PAGE_SIZE_OPTIONS,
    changePageSize: (nextSize: string) => setParams({ size: Number(nextSize), page: 1 }),
    currentPage,
    totalPages,
    goToPage: (page: number) => setParams({ page }),

    // 상세 모달
    detailId,
    openDetail: setDetailId,
    closeDetail: () => setDetailId(null),
  }
}
