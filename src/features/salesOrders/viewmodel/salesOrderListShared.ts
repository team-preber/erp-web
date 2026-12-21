import dayjs from 'dayjs'
import {
  SALES_ORDER_DEFAULT_DAYS,
  SALES_ORDER_DEFAULT_STATUSES,
  SALES_ORDER_MAX_DAYS,
  SALES_ORDER_SORT_OPTIONS,
  SALES_ORDER_STATUS,
  SALES_ORDER_STATUSES,
  type SalesOrderStatus,
} from '@/features/salesOrders/model/salesOrder.constants'
import type { SalesOrderSummary } from '@/features/salesOrders/model/salesOrder.types'
import { formatDateTime } from '@/shared/lib/format/date'
import { formatNumber } from '@/shared/lib/format/number'

// 발주 요청 목록 공용 (본사 목록, 지점 목록)

export type SalesOrderListRow = {
  id: number
  orderNumber: string
  href: string
  // 요청 지점 (본사 목록에서만 열로 보인다)
  branchName: string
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

export type SalesOrderKpiKey = 'active' | 'requested' | 'approved' | 'overdue'

export type SalesOrderKpiCard = {
  key: SalesOrderKpiKey
  label: string
  valueText: string
  isPressed: boolean
  // 확인이 필요한 건이 있으면 "확인 필요" 표시 + 색 (info = 파랑, warning = 주황, danger = 빨강)
  isFlagged: boolean
  flagTone: 'info' | 'warning' | 'danger'
}

export type SalesOrderStatusChip = {
  status: SalesOrderStatus
  label: string
  isPressed: boolean
}

const DATE_FORMAT = 'YYYY-MM-DD'
export const SALES_ORDER_DEFAULT_STATUS_PARAM = SALES_ORDER_DEFAULT_STATUSES.join(',')

// '진행 중' KPI · 지연 기준 = 요청 + 승인 (overview activeCount와 같은 기준)
export const SALES_ORDER_ACTIVE_STATUSES: readonly SalesOrderStatus[] = [
  SALES_ORDER_STATUS.REQUESTED,
  SALES_ORDER_STATUS.APPROVED,
]

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && dayjs(value).isValid()
}

// 오늘 포함 90일
export function defaultSalesOrderRange() {
  const today = dayjs()
  return {
    from: today.subtract(SALES_ORDER_DEFAULT_DAYS - 1, 'day').format(DATE_FORMAT),
    to: today.format(DATE_FORMAT),
  }
}

// 오늘 포함 365일 (서버가 받는 최대 기간). KPI는 기간과 상관없이 세므로, 카드를 누르면 이 기간으로 넓힌다
export function widestSalesOrderRange() {
  const today = dayjs()
  return {
    from: today.subtract(SALES_ORDER_MAX_DAYS - 1, 'day').format(DATE_FORMAT),
    to: today.format(DATE_FORMAT),
  }
}

// 서버 INVALID_PERIOD와 같은 규칙. 문제가 없으면 ''
export function salesOrderRangeError(from: string, to: string): string {
  if (!isDate(from) || !isDate(to)) return '기간을 입력하세요'
  if (dayjs(from).isAfter(dayjs(to))) return '시작일이 종료일보다 늦습니다'
  if (dayjs(to).diff(dayjs(from), 'day') + 1 > SALES_ORDER_MAX_DAYS) {
    return `조회 기간은 최대 ${SALES_ORDER_MAX_DAYS}일입니다`
  }
  return ''
}

// URL의 "REQUESTED,APPROVED" → 상태 배열 (틀린 값은 버리고, 하나도 없으면 기본값)
export function parseSalesOrderStatuses(value: string): SalesOrderStatus[] {
  const picked = SALES_ORDER_STATUSES.filter((status) => value.split(',').includes(status))
  return picked.length > 0 ? picked : [...SALES_ORDER_DEFAULT_STATUSES]
}

// 고른 상태가 target과 정확히 같은지 (순서 무관)
export function isSameStatuses(
  statuses: readonly SalesOrderStatus[],
  target: readonly SalesOrderStatus[],
): boolean {
  return statuses.length === target.length && target.every((status) => statuses.includes(status))
}

export function isOnlyStatus(
  statuses: readonly SalesOrderStatus[],
  status: SalesOrderStatus,
): boolean {
  return statuses.length === 1 && statuses[0] === status
}

export function isSalesOrderSortOption(value: string): boolean {
  return SALES_ORDER_SORT_OPTIONS.some((option) => option.value === value)
}

// 상태 칩을 켜고 끈 결과 (칩 순서 유지, 마지막 하나는 끌 수 없어 null)
export function toggledStatuses(
  statuses: readonly SalesOrderStatus[],
  status: SalesOrderStatus,
): SalesOrderStatus[] | null {
  const isOn = statuses.includes(status)
  if (isOn && statuses.length === 1) return null
  return isOn
    ? statuses.filter((current) => current !== status)
    : SALES_ORDER_STATUSES.filter((current) => current === status || statuses.includes(current))
}

export function toSalesOrderListRow(
  order: SalesOrderSummary,
  userId: number | undefined,
  href: string,
): SalesOrderListRow {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    href,
    branchName: order.branchWarehouseName,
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

export function kpiValueText(value: number | undefined): string {
  return value === undefined ? '-' : formatNumber(value)
}
