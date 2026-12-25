import { useEffect, useState } from 'react'
import {
  SALES_ORDER_DEFAULT_SORT,
  SALES_ORDER_SORT_OPTIONS,
  SALES_ORDER_APPROVED_GROUP,
  SALES_ORDER_REQUESTED_GROUP,
  SALES_ORDER_STATUS_LABEL,
  SALES_ORDER_STATUSES,
  type SalesOrderStatus,
} from '@/features/salesOrders/model/salesOrder.constants'
import type { SalesOrderListRequest } from '@/features/salesOrders/model/salesOrder.types'
import {
  useSalesOrderList,
  useSalesOrderOverview,
} from '@/features/salesOrders/model/salesOrderQueries'
import {
  SALES_ORDER_ACTIVE_STATUSES,
  SALES_ORDER_DEFAULT_STATUS_PARAM,
  defaultSalesOrderRange,
  isSameStatuses,
  isSalesOrderSortOption,
  kpiValueText,
  parseSalesOrderStatuses,
  salesOrderRangeError,
  toSalesOrderListRow,
  toggledStatuses,
  widestSalesOrderRange,
  type SalesOrderKpiCard,
  type SalesOrderStatusChip,
} from '@/features/salesOrders/viewmodel/salesOrderListShared'
import { WAREHOUSE_TYPE } from '@/features/warehouses/model/warehouse.constants'
import type { Warehouse } from '@/features/warehouses/model/warehouse.types'
import { useAllWarehouses } from '@/features/warehouses/model/warehouseQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { LIST_DEFAULT_PAGE_SIZE, toListPageSize } from '@/shared/constants/pagination'
import { ROUTES } from '@/shared/constants/routes'
import { useListParams } from '@/shared/hooks/useListParams'
import type { SearchSelectOption } from '@/shared/ui'

// 지점 필터 '전체'
const ALL = ''

// 지점 창고 (비활성 지점은 흐리게 맨 아래, 지난 요청 조회용)
function toBranchOptions(warehouses: readonly Warehouse[]): SearchSelectOption[] {
  return [
    { value: ALL, label: '지점 전체' },
    ...warehouses
      .filter((warehouse) => warehouse.type === WAREHOUSE_TYPE.BRANCH)
      .map((warehouse) => ({
        value: String(warehouse.id),
        label: warehouse.name,
        isInactive: !warehouse.isActive,
      })),
  ]
}

function toBranchId(value: string): number | undefined {
  return /^[1-9]\d*$/.test(value) ? Number(value) : undefined
}

// SO-01 본사 발주 요청 목록 (전 지점)
export function useSalesOrderListViewModel() {
  // 1. 훅
  const range = defaultSalesOrderRange()
  const { params, setParams, resetParams } = useListParams({
    q: '',
    branch: ALL,
    status: SALES_ORDER_DEFAULT_STATUS_PARAM,
    // 'true'면 지연만
    overdue: '',
    from: range.from,
    to: range.to,
    sort: SALES_ORDER_DEFAULT_SORT,
    size: LIST_DEFAULT_PAGE_SIZE,
    page: 1,
  })
  const userId = useAuthStore((state) => state.user?.id)
  const [keywordDraft, setKeywordDraft] = useState(params.q)
  const [rangeError, setRangeError] = useState('')
  const warehouses = useAllWarehouses(true)

  // URL 값 검증 (틀리면 기본값)
  const branchId = toBranchId(params.branch)
  const statuses = parseSalesOrderStatuses(params.status)
  const isOverdueOnly = params.overdue === 'true'
  const sort = isSalesOrderSortOption(params.sort) ? params.sort : SALES_ORDER_DEFAULT_SORT
  const size = toListPageSize(params.size)
  const isUrlRangeValid = salesOrderRangeError(params.from, params.to) === ''
  const from = isUrlRangeValid ? params.from : range.from
  const to = isUrlRangeValid ? params.to : range.to
  const page = Math.max(params.page, 1)

  const listRequest: SalesOrderListRequest = {
    keyword: params.q.trim() || undefined,
    branchWarehouseId: branchId,
    statuses,
    from,
    to,
    overdue: isOverdueOnly || undefined,
    sort,
    page: page - 1,
    size,
  }
  const orderList = useSalesOrderList(listRequest)
  // 카드 숫자도 고른 지점 기준 (기간, 상태 필터와는 무관하게 지금 시점 집계)
  const overview = useSalesOrderOverview({ branchWarehouseId: branchId })

  // 2. 계산값
  const totalElements = orderList.data?.totalElements ?? 0
  const totalPages = orderList.data?.totalPages ?? 0
  const isOutOfRange = !orderList.isPending && totalPages > 0 && page > totalPages
  const isEmpty = !orderList.isPending && !orderList.isError && totalElements === 0

  const counts = overview.data
  // 요청, 승인 카드는 서버가 처리 중을 합쳐 세므로 필터도 처리 중을 함께 켠다
  const isRequestedOnly = isSameStatuses(statuses, SALES_ORDER_REQUESTED_GROUP) && !isOverdueOnly
  const isApprovedOnly = isSameStatuses(statuses, SALES_ORDER_APPROVED_GROUP) && !isOverdueOnly
  const isActiveOnly = isSameStatuses(statuses, SALES_ORDER_ACTIVE_STATUSES) && !isOverdueOnly
  const kpiCards: SalesOrderKpiCard[] = [
    {
      key: 'active',
      label: '진행 중',
      valueText: kpiValueText(counts?.activeCount),
      isPressed: isActiveOnly,
      isFlagged: false,
      flagTone: 'info',
    },
    {
      key: 'requested',
      label: '승인 대기',
      valueText: kpiValueText(counts?.requestedCount),
      isPressed: isRequestedOnly,
      isFlagged: (counts?.requestedCount ?? 0) > 0,
      flagTone: 'warning',
    },
    {
      key: 'approved',
      label: '도착 대기',
      valueText: kpiValueText(counts?.approvedCount),
      isPressed: isApprovedOnly,
      isFlagged: false,
      flagTone: 'info',
    },
    {
      key: 'overdue',
      label: '지연',
      valueText: kpiValueText(counts?.overdueCount),
      isPressed: isOverdueOnly,
      isFlagged: (counts?.overdueCount ?? 0) > 0,
      flagTone: 'danger',
    },
  ]

  // 범위 밖 페이지(예: 상태가 바뀌어 목록이 줄었을 때)는 서버가 빈 목록을 주므로 마지막 페이지로 보정
  useEffect(() => {
    if (isOutOfRange) setParams({ page: totalPages })
  }, [isOutOfRange, totalPages, setParams])

  // 3. 동작
  const reset = () => {
    setKeywordDraft('')
    setRangeError('')
    resetParams()
  }

  const changeStatuses = (next: readonly SalesOrderStatus[], nextOverdue: boolean) =>
    setParams({ status: next.join(','), overdue: nextOverdue ? 'true' : '', page: 1 })

  // KPI는 기간과 상관없이 세므로, 카드를 누르면 그 조건만 + 기간을 최대(365일)로 넓혀 숫자와 목록을 맞춘다
  const showKpiStatuses = (next: readonly SalesOrderStatus[], nextOverdue: boolean) => {
    const widest = widestSalesOrderRange()
    setRangeError('')
    setParams({
      status: next.join(','),
      overdue: nextOverdue ? 'true' : '',
      from: widest.from,
      to: widest.to,
      page: 1,
    })
  }

  // 눌린 카드를 다시 누르면 상태 · 기간만 처음으로 (지점 · 검색어는 유지)
  const clearKpi = () => {
    setRangeError('')
    setParams({
      status: SALES_ORDER_DEFAULT_STATUS_PARAM,
      overdue: '',
      from: range.from,
      to: range.to,
      page: 1,
    })
  }

  // 잘못된 기간은 URL에 넣지 않고 안내만 한다 (입력칸은 이전 값으로 돌아감)
  const changeRange = (nextFrom: string, nextTo: string) => {
    const error = salesOrderRangeError(nextFrom, nextTo)
    setRangeError(error)
    if (!error) setParams({ from: nextFrom, to: nextTo, page: 1 })
  }

  return {
    // KPI: 그 조건만 + 기간 365일로 보기 ↔ 다시 누르면 상태 · 기간만 처음으로
    kpiCards,
    pressKpi: (key: SalesOrderKpiCard['key']) => {
      if (key === 'active') {
        if (isActiveOnly) clearKpi()
        else showKpiStatuses(SALES_ORDER_ACTIVE_STATUSES, false)
      } else if (key === 'requested') {
        if (isRequestedOnly) clearKpi()
        else showKpiStatuses(SALES_ORDER_REQUESTED_GROUP, false)
      } else if (key === 'approved') {
        if (isApprovedOnly) clearKpi()
        else showKpiStatuses(SALES_ORDER_APPROVED_GROUP, false)
      } else if (isOverdueOnly) clearKpi()
      else showKpiStatuses(SALES_ORDER_ACTIVE_STATUSES, true)
    },

    // 검색 (검색 버튼 · Enter로 적용)
    keywordDraft,
    changeKeywordDraft: setKeywordDraft,
    search: () => setParams({ q: keywordDraft.trim(), page: 1 }),

    // 요청 지점
    branchFilter: {
      value: branchId === undefined ? ALL : String(branchId),
      options: toBranchOptions(warehouses.data ?? []),
      isLoading: warehouses.isPending,
      isError: warehouses.isError,
      onChange: (next: string) => setParams({ branch: next, page: 1 }),
    },

    // 요청일
    from,
    to,
    rangeError,
    changeFrom: (nextFrom: string) => changeRange(nextFrom, to),
    changeTo: (nextTo: string) => changeRange(from, nextTo),

    // 상태 칩 (여러 개, 마지막 하나는 끌 수 없다)
    statusChips: SALES_ORDER_STATUSES.map((status): SalesOrderStatusChip => ({
      status,
      label: SALES_ORDER_STATUS_LABEL[status],
      isPressed: statuses.includes(status),
    })),
    toggleStatus: (status: SalesOrderStatus) => {
      const next = toggledStatuses(statuses, status)
      if (next) changeStatuses(next, isOverdueOnly)
    },
    isOverdueOnly,
    clearOverdue: () => setParams({ overdue: '', page: 1 }),

    // 정렬 (서버 허용 3가지)
    sort,
    sortOptions: SALES_ORDER_SORT_OPTIONS,
    changeSort: (next: string) => setParams({ sort: next, page: 1 }),

    reset,
    isSearching: orderList.isFetching,

    // 목록
    rows: (orderList.data?.orders ?? []).map((order) =>
      toSalesOrderListRow(order, userId, ROUTES.soDetail(String(order.id))),
    ),
    isLoading: orderList.isPending,
    isError: orderList.isError,
    errorMessage: isApiError(orderList.error)
      ? orderList.error.message
      : '발주 요청 목록을 불러오지 못했습니다.',
    retry: () => void orderList.refetch(),
    isEmpty,
    totalElements,

    // 페이지
    pageSize: size,
    changePageSize: (next: number) => setParams({ size: next, page: 1 }),
    currentPage: Math.min(page, Math.max(totalPages, 1)),
    totalPages,
    goToPage: (next: number) => setParams({ page: next }),
  }
}
