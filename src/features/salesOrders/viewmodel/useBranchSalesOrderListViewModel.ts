import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import {
  SALES_ORDER_DEFAULT_DAYS,
  SALES_ORDER_DEFAULT_SORT,
  SALES_ORDER_DEFAULT_STATUSES,
  SALES_ORDER_MAX_DAYS,
  SALES_ORDER_SORT_OPTIONS,
  SALES_ORDER_STATUS,
  SALES_ORDER_STATUSES,
  type SalesOrderStatus,
} from '@/features/salesOrders/model/salesOrder.constants'
import type {
  SalesOrderListRequest,
  SalesOrderSummary,
} from '@/features/salesOrders/model/salesOrder.types'
import {
  useSalesOrderList,
  useSalesOrderOverview,
} from '@/features/salesOrders/model/salesOrderQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { usePermission } from '@/shared/auth/usePermission'
import { LIST_DEFAULT_PAGE_SIZE, toListPageSize } from '@/shared/constants/pagination'
import { ROUTES } from '@/shared/constants/routes'
import { useListParams } from '@/shared/hooks/useListParams'
import { formatDateTime } from '@/shared/lib/format/date'
import { formatNumber } from '@/shared/lib/format/number'

export type BranchSalesOrderRow = {
  id: number
  orderNumber: string
  href: string
  requestedByName: string
  // 로그인 사용자가 작성한 요청
  isMine: boolean
  requestedText: string
  desiredArrivalText: string
  // 지연이면 '지연 D+3', 아니면 ''
  overdueText: string
  isUrgent: boolean
  lineCountText: string
  status: SalesOrderStatus
  // 도착 대기(APPROVED) 행은 옅은 배경, 반려 · 취소 행은 흐린 글자
  isAwaitingArrival: boolean
  isMuted: boolean
}

export type BranchSalesOrderKpiCard = {
  key: 'active' | 'requested' | 'approved'
  label: string
  valueText: string
  sub: string
  isPressed: boolean
  // 도착 대기가 있으면 "확인 필요" 표시
  isFlagged: boolean
}

export type SalesOrderStatusChip = {
  status: SalesOrderStatus
  isPressed: boolean
}

const DATE_FORMAT = 'YYYY-MM-DD'
const DEFAULT_STATUS_PARAM = SALES_ORDER_DEFAULT_STATUSES.join(',')

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && dayjs(value).isValid()
}

// 오늘 포함 90일
function defaultRange() {
  const today = dayjs()
  return {
    from: today.subtract(SALES_ORDER_DEFAULT_DAYS - 1, 'day').format(DATE_FORMAT),
    to: today.format(DATE_FORMAT),
  }
}

// 서버 INVALID_PERIOD와 같은 규칙. 문제가 없으면 ''
function rangeErrorOf(from: string, to: string): string {
  if (!isDate(from) || !isDate(to)) return '기간을 입력하세요'
  if (dayjs(from).isAfter(dayjs(to))) return '시작일이 종료일보다 늦습니다'
  if (dayjs(to).diff(dayjs(from), 'day') + 1 > SALES_ORDER_MAX_DAYS) {
    return `조회 기간은 최대 ${SALES_ORDER_MAX_DAYS}일입니다`
  }
  return ''
}

// URL의 "REQUESTED,APPROVED" → 상태 배열 (틀린 값은 버리고, 하나도 없으면 기본값)
function parseStatuses(value: string): SalesOrderStatus[] {
  const picked = SALES_ORDER_STATUSES.filter((status) => value.split(',').includes(status))
  return picked.length > 0 ? picked : [...SALES_ORDER_DEFAULT_STATUSES]
}

function isOnly(statuses: readonly SalesOrderStatus[], status: SalesOrderStatus): boolean {
  return statuses.length === 1 && statuses[0] === status
}

function isSortOption(value: string): boolean {
  return SALES_ORDER_SORT_OPTIONS.some((option) => option.value === value)
}

function toRow(order: SalesOrderSummary, userId: number | undefined): BranchSalesOrderRow {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    href: ROUTES.branchOrderDetail(String(order.id)),
    requestedByName: order.requestedByName,
    isMine: order.requestedByUserId === userId,
    requestedText: formatDateTime(order.requestedAt),
    desiredArrivalText: order.desiredArrivalDate,
    // 지연 일수는 서버가 KST 기준으로 계산해 준다
    overdueText: order.isOverdue ? `지연 D+${order.overdueDays}` : '',
    isUrgent: order.isUrgent,
    lineCountText: formatNumber(order.lineCount),
    status: order.status,
    isAwaitingArrival: order.status === SALES_ORDER_STATUS.APPROVED,
    isMuted:
      order.status === SALES_ORDER_STATUS.REJECTED || order.status === SALES_ORDER_STATUS.CANCELED,
  }
}

export function useBranchSalesOrderListViewModel() {
  // 1. 훅
  const range = defaultRange()
  const { params, setParams, resetParams } = useListParams({
    q: '',
    status: DEFAULT_STATUS_PARAM,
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
  const statuses = parseStatuses(params.status)
  const isOverdueOnly = params.overdue === 'true'
  const sort = isSortOption(params.sort) ? params.sort : SALES_ORDER_DEFAULT_SORT
  const size = toListPageSize(params.size)
  const isUrlRangeValid = rangeErrorOf(params.from, params.to) === ''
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
  const kpiValue = (value: number | undefined) => (value === undefined ? '-' : formatNumber(value))
  const isRequestedOnly = isOnly(statuses, SALES_ORDER_STATUS.REQUESTED) && !isOverdueOnly
  const isApprovedOnly = isOnly(statuses, SALES_ORDER_STATUS.APPROVED) && !isOverdueOnly
  const kpiCards: BranchSalesOrderKpiCard[] = [
    {
      key: 'active',
      label: '진행 중',
      valueText: kpiValue(counts?.activeCount),
      sub: 'REQUESTED + APPROVED',
      isPressed: false,
      isFlagged: false,
    },
    {
      key: 'requested',
      label: '승인 대기',
      valueText: kpiValue(counts?.requestedCount),
      sub: 'REQUESTED, 본사 검토 중',
      isPressed: isRequestedOnly,
      isFlagged: false,
    },
    {
      key: 'approved',
      label: '도착 대기',
      valueText: kpiValue(counts?.approvedCount),
      sub: 'APPROVED, 승인 완료 미수령 → 도착 확인',
      isPressed: isApprovedOnly,
      isFlagged: (counts?.approvedCount ?? 0) > 0,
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
    const error = rangeErrorOf(nextFrom, nextTo)
    setRangeError(error)
    if (!error) setParams({ from: nextFrom, to: nextTo, page: 1 })
  }

  return {
    branchName,
    canCreate,
    createHref: ROUTES.branchOrderCreate,

    // KPI: '진행 중'은 처음 조건으로, 나머지는 그 상태만 보기 ↔ 다시 누르면 해제
    kpiCards,
    pressKpi: (key: BranchSalesOrderKpiCard['key']) => {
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
      const isOn = statuses.includes(status)
      if (isOn && statuses.length === 1) return
      const next = isOn
        ? statuses.filter((current) => current !== status)
        : SALES_ORDER_STATUSES.filter((current) => current === status || statuses.includes(current))
      changeStatuses(next, isOverdueOnly)
    },
    // 상태별 건수 (완료 · 취소/거절은 서버 기준 최근 30일)
    activeCountText: kpiValue(counts?.activeCount),
    receivedCountText: kpiValue(counts?.receivedCount),
    closedCountText: kpiValue(counts?.rejectedOrCanceledCount),
    isOverdueOnly,
    clearOverdue: () => setParams({ overdue: '', page: 1 }),

    // 정렬 (서버 허용 3가지)
    sort,
    sortOptions: SALES_ORDER_SORT_OPTIONS,
    changeSort: (next: string) => setParams({ sort: next, page: 1 }),

    reset,
    isSearching: orderList.isFetching,

    // 목록
    rows: (orderList.data?.orders ?? []).map((order) => toRow(order, userId)),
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
