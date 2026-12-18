import { useEffect, useState } from 'react'
import {
  SALES_ORDER_DEFAULT_SORT,
  SALES_ORDER_DEFAULT_STATUSES,
  SALES_ORDER_SORT_OPTIONS,
  SALES_ORDER_STATUS,
  SALES_ORDER_STATUSES,
  type SalesOrderStatus,
} from '@/features/salesOrders/model/salesOrder.constants'
import type { SalesOrderListRequest } from '@/features/salesOrders/model/salesOrder.types'
import {
  useSalesOrderList,
  useSalesOrderOverview,
} from '@/features/salesOrders/model/salesOrderQueries'
import {
  SALES_ORDER_DEFAULT_STATUS_PARAM,
  defaultSalesOrderRange,
  isOnlyStatus,
  isSalesOrderSortOption,
  kpiValueText,
  parseSalesOrderStatuses,
  salesOrderRangeError,
  toSalesOrderListRow,
  toggledStatuses,
  type SalesOrderKpiCard,
  type SalesOrderStatusChip,
} from '@/features/salesOrders/viewmodel/salesOrderListShared'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { usePermission } from '@/shared/auth/usePermission'
import { LIST_DEFAULT_PAGE_SIZE, toListPageSize } from '@/shared/constants/pagination'
import { ROUTES } from '@/shared/constants/routes'
import { useListParams } from '@/shared/hooks/useListParams'

// SO-04 지점 발주 목록. 목록 행, 기간, 상태 칩 계산은 본사 목록과 공용 (salesOrderListShared)
export function useBranchSalesOrderListViewModel() {
  // 1. 훅
  const range = defaultSalesOrderRange()
  const { params, setParams, resetParams } = useListParams({
    q: '',
    status: SALES_ORDER_DEFAULT_STATUS_PARAM,
    // 'true'면 지연만
    overdue: '',
    from: range.from,
    to: range.to,
    sort: SALES_ORDER_DEFAULT_SORT,
    size: LIST_DEFAULT_PAGE_SIZE,
    page: 1,
  })
  const branchName = useAuthStore((state) => state.user?.tenancy.name ?? '')
  const userId = useAuthStore((state) => state.user?.id)
  const canCreate = usePermission('branchOrder.create')
  const [keywordDraft, setKeywordDraft] = useState(params.q)
  const [rangeError, setRangeError] = useState('')

  // URL 값 검증 (틀리면 기본값)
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
    statuses,
    from,
    to,
    overdue: isOverdueOnly || undefined,
    sort,
    page: page - 1,
    size,
  }
  const orderList = useSalesOrderList(listRequest)
  // 지점 역할은 서버가 토큰의 지점으로 집계한다 (branchWarehouseId를 보내지 않음)
  const overview = useSalesOrderOverview({})

  // 2. 계산값
  const totalElements = orderList.data?.totalElements ?? 0
  const totalPages = orderList.data?.totalPages ?? 0
  const isOutOfRange = !orderList.isPending && totalPages > 0 && page > totalPages
  const isEmpty = !orderList.isPending && !orderList.isError && totalElements === 0

  const counts = overview.data
  const isRequestedOnly = isOnlyStatus(statuses, SALES_ORDER_STATUS.REQUESTED) && !isOverdueOnly
  const isApprovedOnly = isOnlyStatus(statuses, SALES_ORDER_STATUS.APPROVED) && !isOverdueOnly
  const kpiCards: SalesOrderKpiCard[] = [
    {
      key: 'active',
      label: '진행 중',
      valueText: kpiValueText(counts?.activeCount),
      sub: 'REQUESTED + APPROVED',
      isPressed: false,
      isFlagged: false,
      flagTone: 'info',
    },
    {
      key: 'requested',
      label: '승인 대기',
      valueText: kpiValueText(counts?.requestedCount),
      sub: 'REQUESTED, 본사 검토 중',
      isPressed: isRequestedOnly,
      isFlagged: false,
      flagTone: 'info',
    },
    {
      key: 'approved',
      label: '도착 대기',
      valueText: kpiValueText(counts?.approvedCount),
      sub: 'APPROVED, 승인 완료 미수령 → 도착 확인',
      isPressed: isApprovedOnly,
      isFlagged: (counts?.approvedCount ?? 0) > 0,
      flagTone: 'info',
    },
  ]

  // 범위 밖 페이지(예: 마지막 행을 지운 뒤)는 서버가 빈 목록을 주므로 마지막 페이지로 보정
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

  // 잘못된 기간은 URL에 넣지 않고 안내만 한다 (입력칸은 이전 값으로 돌아감)
  const changeRange = (nextFrom: string, nextTo: string) => {
    const error = salesOrderRangeError(nextFrom, nextTo)
    setRangeError(error)
    if (!error) setParams({ from: nextFrom, to: nextTo, page: 1 })
  }

  return {
    branchName,
    canCreate,
    createHref: ROUTES.branchOrderCreate,

    // KPI: '진행 중'은 처음 조건으로, 나머지는 그 상태만 보기 ↔ 다시 누르면 해제
    kpiCards,
    pressKpi: (key: SalesOrderKpiCard['key']) => {
      if (key === 'active') reset()
      else if (key === 'requested')
        changeStatuses(
          isRequestedOnly ? SALES_ORDER_DEFAULT_STATUSES : [SALES_ORDER_STATUS.REQUESTED],
          false,
        )
      else
        changeStatuses(
          isApprovedOnly ? SALES_ORDER_DEFAULT_STATUSES : [SALES_ORDER_STATUS.APPROVED],
          false,
        )
    },

    // 검색 (검색 버튼 · Enter로 적용)
    keywordDraft,
    changeKeywordDraft: setKeywordDraft,
    search: () => setParams({ q: keywordDraft.trim(), page: 1 }),

    // 요청일
    from,
    to,
    rangeError,
    changeFrom: (nextFrom: string) => changeRange(nextFrom, to),
    changeTo: (nextTo: string) => changeRange(from, nextTo),

    // 상태 칩 (여러 개, 마지막 하나는 끌 수 없다)
    statusChips: SALES_ORDER_STATUSES.map((status): SalesOrderStatusChip => ({
      status,
      isPressed: statuses.includes(status),
    })),
    toggleStatus: (status: SalesOrderStatus) => {
      const next = toggledStatuses(statuses, status)
      if (next) changeStatuses(next, isOverdueOnly)
    },
    // 상태별 건수 (완료 · 취소/거절은 서버 기준 최근 30일)
    activeCountText: kpiValueText(counts?.activeCount),
    receivedCountText: kpiValueText(counts?.receivedCount),
    closedCountText: kpiValueText(counts?.rejectedOrCanceledCount),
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
      toSalesOrderListRow(order, userId, ROUTES.branchOrderDetail(String(order.id))),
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
