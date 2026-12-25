import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import {
  PURCHASE_ORDER_CONFIRMED_GROUP,
  PURCHASE_ORDER_DEFAULT_DAYS,
  PURCHASE_ORDER_DEFAULT_SORT,
  PURCHASE_ORDER_DEFAULT_STATUSES,
  PURCHASE_ORDER_MAX_DAYS,
  PURCHASE_ORDER_SOON_DAYS,
  PURCHASE_ORDER_SORT_CUSTOM,
  PURCHASE_ORDER_SORT_CUSTOM_OPTION,
  PURCHASE_ORDER_SORT_FIELD,
  PURCHASE_ORDER_SORT_OPTIONS,
  PURCHASE_ORDER_STATUS,
  PURCHASE_ORDER_STATUS_LABEL,
  PURCHASE_ORDER_STATUSES,
  type PurchaseOrderSortField,
  type PurchaseOrderStatus,
} from '@/features/purchaseOrders/model/purchaseOrder.constants'
import type {
  PurchaseOrderListRequest,
  PurchaseOrderOverviewRequest,
  PurchaseOrderSummary,
} from '@/features/purchaseOrders/model/purchaseOrder.types'
import {
  usePurchaseOrderList,
  usePurchaseOrderOverview,
} from '@/features/purchaseOrders/model/purchaseOrderQueries'
import type { VendorOption } from '@/features/vendors/model/vendor.types'
import { useVendorOptions } from '@/features/vendors/model/vendorQueries'
import { WAREHOUSE_TYPE } from '@/features/warehouses/model/warehouse.constants'
import type { Warehouse } from '@/features/warehouses/model/warehouse.types'
import { useAllWarehouses } from '@/features/warehouses/model/warehouseQueries'
import { isApiError } from '@/shared/api/apiError'
import { usePermission } from '@/shared/auth/usePermission'
import { ROUTES } from '@/shared/constants/routes'
import { LIST_DEFAULT_PAGE_SIZE, toListPageSize } from '@/shared/constants/pagination'
import { useListParams } from '@/shared/hooks/useListParams'
import { formatDate } from '@/shared/lib/format/date'
import { formatNumber, formatWon } from '@/shared/lib/format/number'
import type { SearchSelectOption } from '@/shared/ui'
import { EMPTY_TEXT } from '@/shared/lib/format/empty'

type SortDirection = 'asc' | 'desc'

export type PurchaseOrderListRow = {
  id: number
  orderNumber: string
  href: string
  vendorName: string
  warehouseName: string
  createdText: string
  etaText: string
  // 지연 D+n(빨강), 7일 이내 D-n(회색)
  etaBadge: { text: string; isLate: boolean } | null
  lineCountText: string
  quantityText: string
  amountText: string
  status: PurchaseOrderStatus
  isCanceled: boolean
}

export type PurchaseOrderKpiCard = {
  key: 'total' | 'draft' | 'confirmed' | 'overdue'
  label: string
  valueText: string
  isPressed: boolean
  // 0보다 크면 "확인 필요" 표시
  flagTone: 'warning' | 'danger' | null
}

export type PurchaseOrderStatusChip = {
  status: PurchaseOrderStatus
  label: string
  isPressed: boolean
}

const ALL = ''
const DATE_FORMAT = 'YYYY-MM-DD'
const DEFAULT_STATUS_PARAM = PURCHASE_ORDER_DEFAULT_STATUSES.join(',')

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && dayjs(value).isValid()
}

function isSortField(value: string): value is PurchaseOrderSortField {
  return Object.values(PURCHASE_ORDER_SORT_FIELD).some((field) => field === value)
}

function parseSort(sort: string): { field: PurchaseOrderSortField; direction: SortDirection } {
  const [field = '', direction = ''] = sort.split(',')
  if (isSortField(field) && (direction === 'asc' || direction === 'desc')) {
    return { field, direction }
  }
  return { field: PURCHASE_ORDER_SORT_FIELD.CREATED_AT, direction: 'desc' }
}

// URL의 "DRAFT,CONFIRMED" → 상태 배열 (틀린 값은 버리고, 하나도 없으면 기본값)
function parseStatuses(value: string): PurchaseOrderStatus[] {
  const statuses = PURCHASE_ORDER_STATUSES.filter((status) => value.split(',').includes(status))
  return statuses.length > 0 ? statuses : [...PURCHASE_ORDER_DEFAULT_STATUSES]
}

function isOnly(statuses: readonly PurchaseOrderStatus[], status: PurchaseOrderStatus): boolean {
  return statuses.length === 1 && statuses[0] === status
}

// 순서와 상관없이 같은 상태 묶음인지
function isSameStatuses(
  statuses: readonly PurchaseOrderStatus[],
  group: readonly PurchaseOrderStatus[],
): boolean {
  return statuses.length === group.length && group.every((status) => statuses.includes(status))
}

function toId(value: string): number | undefined {
  return /^\d+$/.test(value) ? Number(value) : undefined
}

// 오늘 포함 90일 (브라우저 시간 = KST 기준)
function defaultRange() {
  const today = dayjs()
  return {
    from: today.subtract(PURCHASE_ORDER_DEFAULT_DAYS - 1, 'day').format(DATE_FORMAT),
    to: today.format(DATE_FORMAT),
  }
}

// 종료일 기준 365일을 넘으면 시작일을 당긴다
function clampFrom(from: string, to: string): string {
  const earliest = dayjs(to).subtract(PURCHASE_ORDER_MAX_DAYS - 1, 'day')
  return dayjs(from).isBefore(earliest) ? earliest.format(DATE_FORMAT) : from
}

// 지연 여부는 서버 overdue를 따르고, D-n은 오늘과 예정일로 계산
function toEtaBadge(order: PurchaseOrderSummary, today: string): PurchaseOrderListRow['etaBadge'] {
  const diff = dayjs(order.expectedArrivalDate).diff(dayjs(today), 'day')
  if (order.isOverdue) return { text: `D+${Math.abs(diff)}`, isLate: true }
  const isOpen =
    order.status === PURCHASE_ORDER_STATUS.DRAFT ||
    order.status === PURCHASE_ORDER_STATUS.CONFIRMED ||
    order.status === PURCHASE_ORDER_STATUS.RECEIVING
  if (!isOpen || diff < 0 || diff > PURCHASE_ORDER_SOON_DAYS) return null
  return { text: diff === 0 ? 'D-Day' : `D-${diff}`, isLate: false }
}

function toRow(order: PurchaseOrderSummary, today: string): PurchaseOrderListRow {
  const isCanceled = order.status === PURCHASE_ORDER_STATUS.CANCELED
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    href: ROUTES.poDetail(String(order.id)),
    vendorName: order.vendorName,
    warehouseName: order.warehouseName,
    createdText: formatDate(order.createdAt),
    // 취소된 주문의 예정일은 표시하지 않는다
    etaText: isCanceled ? EMPTY_TEXT : order.expectedArrivalDate,
    etaBadge: isCanceled ? null : toEtaBadge(order, today),
    lineCountText: formatNumber(order.lineCount),
    quantityText: order.totalQuantity === null ? EMPTY_TEXT : formatNumber(order.totalQuantity),
    amountText: formatWon(order.totalAmount),
    status: order.status,
    isCanceled,
  }
}

// 공급사 선택지: 전체 + 이름순 (거래 중단은 맨 아래 회색)
function toVendorOptions(vendors: readonly VendorOption[]): SearchSelectOption[] {
  return [
    { value: ALL, label: '공급사 전체' },
    ...vendors.map((vendor) => ({
      value: String(vendor.id),
      label: vendor.name,
      subLabel: vendor.code,
      isInactive: !vendor.isActive,
    })),
  ]
}

// 납품 창고 선택지: 전체 + 권역 창고 (비활성은 맨 아래 회색)
function toWarehouseOptions(warehouses: readonly Warehouse[]): SearchSelectOption[] {
  return [
    { value: ALL, label: '납품 창고 전체' },
    ...warehouses
      .filter((warehouse) => warehouse.type === WAREHOUSE_TYPE.HQ)
      .map((warehouse) => ({
        value: String(warehouse.id),
        label: warehouse.name,
        isInactive: !warehouse.isActive,
      })),
  ]
}

export function usePurchaseOrderListViewModel() {
  // 1. 훅
  const range = defaultRange()
  const { params, setParams, resetParams } = useListParams({
    q: '',
    vendor: ALL,
    warehouse: ALL,
    status: DEFAULT_STATUS_PARAM,
    // 'true'면 지연(확정 + 예정일 경과)만
    overdue: '',
    from: range.from,
    to: range.to,
    sort: PURCHASE_ORDER_DEFAULT_SORT,
    size: LIST_DEFAULT_PAGE_SIZE,
    page: 1,
  })
  const canCreate = usePermission('po.create')
  const [keywordDraft, setKeywordDraft] = useState(params.q)
  // 365일을 넘겨 시작일을 자동으로 당겼을 때 안내
  const [isRangeCorrected, setIsRangeCorrected] = useState(false)

  const vendorOptions = useVendorOptions()
  const warehouses = useAllWarehouses(true)

  const statuses = parseStatuses(params.status)
  const isOverdueOnly = params.overdue === 'true'
  const vendorId = toId(params.vendor)
  const warehouseId = toId(params.warehouse)
  const sortParam = parseSort(params.sort)
  const sort = `${sortParam.field},${sortParam.direction}`
  const size = toListPageSize(params.size)
  const to = isDate(params.to) ? params.to : range.to
  const from = isDate(params.from) ? clampFrom(params.from, to) : range.from
  // 시작일이 종료일보다 늦으면 조회 x
  const isRangeReversed = dayjs(from).isAfter(dayjs(to))

  const listRequest: PurchaseOrderListRequest = {
    keyword: params.q.trim() || undefined,
    status: statuses,
    vendorId,
    warehouseId,
    from,
    to,
    overdue: isOverdueOnly || undefined,
    sort,
    page: params.page - 1,
    size,
  }
  const overviewRequest: PurchaseOrderOverviewRequest = { vendorId, warehouseId, from, to }
  const orderList = usePurchaseOrderList(listRequest, !isRangeReversed)
  const overview = usePurchaseOrderOverview(overviewRequest, !isRangeReversed)

  // 2. 계산값
  const data = isRangeReversed ? undefined : orderList.data
  const totalElements = data?.totalElements ?? 0
  const totalPages = data?.totalPages ?? 0
  const currentPage = Math.min(params.page, Math.max(totalPages, 1))
  const isOutOfRange =
    !isRangeReversed && !orderList.isPending && totalPages > 0 && params.page > totalPages
  const isEmpty =
    !isRangeReversed && !orderList.isPending && !orderList.isError && totalElements === 0
  const today = dayjs().format(DATE_FORMAT)

  const isPresetSort = PURCHASE_ORDER_SORT_OPTIONS.some((option) => option.value === sort)
  const sortOptions = isPresetSort
    ? PURCHASE_ORDER_SORT_OPTIONS
    : [...PURCHASE_ORDER_SORT_OPTIONS, PURCHASE_ORDER_SORT_CUSTOM_OPTION]

  const counts = isRangeReversed ? undefined : overview.data
  const kpiValue = (value: number | undefined) => (value === undefined ? '-' : formatNumber(value))
  const isDraftOnly = isOnly(statuses, PURCHASE_ORDER_STATUS.DRAFT) && !isOverdueOnly
  // 입고 대기 카드는 서버가 입고 처리 중을 합쳐 세므로 필터도 확정 + 입고 처리 중
  const isConfirmedOnly = isSameStatuses(statuses, PURCHASE_ORDER_CONFIRMED_GROUP) && !isOverdueOnly
  const kpiCards: PurchaseOrderKpiCard[] = [
    {
      key: 'total',
      label: '전체 PO',
      valueText: kpiValue(counts?.totalCount),
      isPressed: false,
      flagTone: null,
    },
    {
      key: 'draft',
      label: '확정 대기',
      valueText: kpiValue(counts?.draftCount),
      isPressed: isDraftOnly,
      flagTone: counts?.draftCount ? 'warning' : null,
    },
    {
      key: 'confirmed',
      label: '입고 대기',
      valueText: kpiValue(counts?.confirmedCount),
      isPressed: isConfirmedOnly,
      flagTone: null,
    },
    {
      key: 'overdue',
      label: '지연',
      valueText: kpiValue(counts?.overdueCount),
      isPressed: isOverdueOnly,
      flagTone: counts?.overdueCount ? 'danger' : null,
    },
  ]

  // 범위 밖 페이지는 서버가 빈 목록을 주므로 마지막 페이지로 보정
  useEffect(() => {
    if (isOutOfRange) setParams({ page: totalPages })
  }, [isOutOfRange, totalPages, setParams])

  // 3. 동작
  const reset = () => {
    setKeywordDraft('')
    setIsRangeCorrected(false)
    resetParams()
  }

  const changeStatuses = (next: readonly PurchaseOrderStatus[], nextOverdue: boolean) =>
    setParams({ status: next.join(','), overdue: nextOverdue ? 'true' : '', page: 1 })

  // 날짜를 바꿀 때 365일을 넘으면 종료일 기준으로 시작일을 당긴다
  const changeRange = (nextFrom: string, nextTo: string) => {
    if (!isDate(nextFrom) || !isDate(nextTo)) return
    const clamped = clampFrom(nextFrom, nextTo)
    setIsRangeCorrected(clamped !== nextFrom)
    setParams({ from: clamped, to: nextTo, page: 1 })
  }

  return {
    canCreate,
    createHref: ROUTES.poCreate,

    // KPI: 전체 PO는 처음 조건으로, 나머지는 상태 필터를 켜고 다시 누르면 끈다
    kpiCards,
    pressKpi: (key: PurchaseOrderKpiCard['key']) => {
      const defaults = PURCHASE_ORDER_DEFAULT_STATUSES
      if (key === 'total') reset()
      else if (key === 'draft')
        changeStatuses(isDraftOnly ? defaults : [PURCHASE_ORDER_STATUS.DRAFT], false)
      else if (key === 'confirmed')
        changeStatuses(isConfirmedOnly ? defaults : PURCHASE_ORDER_CONFIRMED_GROUP, false)
      else
        changeStatuses(isOverdueOnly ? defaults : [PURCHASE_ORDER_STATUS.CONFIRMED], !isOverdueOnly)
    },

    // 검색 (검색 버튼,Enter로 적용)
    keywordDraft,
    changeKeywordDraft: setKeywordDraft,
    search: () => setParams({ q: keywordDraft.trim(), page: 1 }),

    // 공급사 (거래 중단 포함)
    vendor: vendorId === undefined ? ALL : String(vendorId),
    vendorOptions: toVendorOptions(vendorOptions.data ?? []),
    isVendorLoading: vendorOptions.isPending,
    isVendorError: vendorOptions.isError,
    changeVendor: (next: string) => setParams({ vendor: next, page: 1 }),

    // 납품 창고 (권역 창고, 비활성 포함)
    warehouse: warehouseId === undefined ? ALL : String(warehouseId),
    warehouseOptions: toWarehouseOptions(warehouses.data ?? []),
    isWarehouseLoading: warehouses.isPending,
    isWarehouseError: warehouses.isError,
    changeWarehouse: (next: string) => setParams({ warehouse: next, page: 1 }),

    // 등록일
    from,
    to,
    changeFrom: (nextFrom: string) => changeRange(nextFrom, to),
    changeTo: (nextTo: string) => changeRange(from, nextTo),
    isRangeReversed,
    rangeNotice: isRangeReversed
      ? '시작일은 종료일보다 늦을 수 없습니다. 조회가 차단되었습니다.'
      : isRangeCorrected
        ? `조회 기간은 최대 ${PURCHASE_ORDER_MAX_DAYS}일입니다. 종료일 기준 ${PURCHASE_ORDER_MAX_DAYS}일로 자동 보정되었습니다.`
        : '',

    // 상태 (여러 개, 마지막 하나는 끌 수 없다)
    statusChips: PURCHASE_ORDER_STATUSES.map((status): PurchaseOrderStatusChip => ({
      status,
      label: PURCHASE_ORDER_STATUS_LABEL[status],
      isPressed: statuses.includes(status),
    })),
    toggleStatus: (status: PurchaseOrderStatus) => {
      const isOn = statuses.includes(status)
      if (isOn && statuses.length === 1) return
      const next = isOn
        ? statuses.filter((current) => current !== status)
        : PURCHASE_ORDER_STATUSES.filter(
            (current) => current === status || statuses.includes(current),
          )
      changeStatuses(next, isOverdueOnly)
    },
    isOverdueOnly,
    clearOverdue: () => setParams({ overdue: '', page: 1 }),

    // 정렬 드롭다운 (열 제목과 같은 sort 값)
    sortValue: isPresetSort ? sort : PURCHASE_ORDER_SORT_CUSTOM,
    sortOptions,
    changeSortOption: (next: string) => {
      if (next !== PURCHASE_ORDER_SORT_CUSTOM) setParams({ sort: next, page: 1 })
    },

    // 처음 상태로 (검색어,공급사,창고 해제, 최근 90일, 기본 상태, 등록일 최신순, 1페이지)
    reset,
    isSearching: orderList.isFetching,

    // 목록
    totalElements,
    rows: (data?.orders ?? []).map((order) => toRow(order, today)),
    isLoading: !isRangeReversed && orderList.isPending,
    isError: !isRangeReversed && orderList.isError,
    errorMessage: isApiError(orderList.error)
      ? orderList.error.message
      : '구매 주문 목록을 불러오지 못했습니다.',
    retry: () => void orderList.refetch(),
    isEmpty,

    // 열 제목 정렬: 처음 누르면 내림차순, 같은 열을 다시 누르면 방향을 바꾼다
    sortField: sortParam.field,
    sortDirection: sortParam.direction,
    toggleSort: (field: PurchaseOrderSortField) => {
      const nextDirection =
        field === sortParam.field ? (sortParam.direction === 'asc' ? 'desc' : 'asc') : 'desc'
      setParams({ sort: `${field},${nextDirection}`, page: 1 })
    },

    // 페이지
    pageSize: size,
    changePageSize: (next: number) => setParams({ size: next, page: 1 }),
    currentPage,
    totalPages,
    goToPage: (page: number) => setParams({ page }),
  }
}
