import dayjs from 'dayjs'
import { useState } from 'react'
import { useParams } from 'react-router'
import {
  SALES_ORDER_ACTION,
  SALES_ORDER_LINE_STATE_LABEL,
  SALES_ORDER_REASON_LABEL,
  SALES_ORDER_STATUS,
  type SalesOrderAction,
  type SalesOrderStatus,
} from '@/features/salesOrders/model/salesOrder.constants'
import type {
  SalesOrderDetail,
  SalesOrderHistory,
} from '@/features/salesOrders/model/salesOrder.types'
import { useSalesOrderDetail } from '@/features/salesOrders/model/salesOrderQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { ROLE_LABEL } from '@/shared/auth/permissions'
import { TENANCY_TYPE } from '@/shared/auth/types'
import { ROUTES } from '@/shared/constants/routes'
import { formatDateTime } from '@/shared/lib/format/date'
import { formatNumber } from '@/shared/lib/format/number'

// 상세에서 여는 모달. 취소 = 지점 · 본사 공용, 승인 · 반려 = 본사
export type SalesOrderDialog = 'cancel' | 'approve' | 'reject' | null

export type SalesOrderActionButton = {
  action: SalesOrderAction
  label: string
  // primary = 남색, danger = 빨간 글자 흰 버튼, secondary = 흰 버튼
  tone: 'primary' | 'danger' | 'secondary'
  // 값이 있으면 버튼 대신 링크 (도착 확인 → SO-06)
  href: string
}

export type SalesOrderInfoField = {
  label: string
  value: string
  sub: string
  isDanger: boolean
}

export type SalesOrderLineRow = {
  key: number
  itemName: string
  itemSku: string
  isUrgent: boolean
  unit: string
  quantityText: string
  stateText: string
  status: SalesOrderStatus
}

export type SalesOrderHistoryRow = {
  key: string
  status: SalesOrderStatus
  atText: string
  byText: string
  note: string
  // 반려 · 취소 메모 (카드로 표시)
  memo: string
}

// 버튼 순서 (오른쪽이 주 동작): 취소 · 거절 · 승인 / 요청 취소 · 도착 확인
const ACTION_ORDER: readonly SalesOrderAction[] = [
  SALES_ORDER_ACTION.CANCEL,
  SALES_ORDER_ACTION.REJECT,
  SALES_ORDER_ACTION.APPROVE,
  SALES_ORDER_ACTION.RECEIVE,
]

function toActionButton(
  action: SalesOrderAction,
  order: SalesOrderDetail,
  isBranch: boolean,
): SalesOrderActionButton {
  if (action === SALES_ORDER_ACTION.CANCEL) {
    return {
      action,
      label: isBranch ? '요청 취소' : '취소',
      tone: isBranch ? 'danger' : 'secondary',
      href: '',
    }
  }
  if (action === SALES_ORDER_ACTION.REJECT)
    return { action, label: '거절', tone: 'danger', href: '' }
  if (action === SALES_ORDER_ACTION.APPROVE)
    return { action, label: '승인', tone: 'primary', href: '' }
  return {
    action,
    label: '도착 확인',
    tone: 'primary',
    href: ROUTES.branchOrderReceive(String(order.id)),
  }
}

// 도착 희망일 옆: 도착 완료일 · 지연 D+n · 남은 D-n
function toArrivalSub(order: SalesOrderDetail, today: string): { text: string; isDanger: boolean } {
  if (order.status === SALES_ORDER_STATUS.RECEIVED && order.arrivalDate) {
    return { text: `${dayjs(order.arrivalDate).format('MM-DD')} 도착`, isDanger: false }
  }
  if (order.isOverdue) return { text: `지연 D+${order.overdueDays}`, isDanger: true }
  const isOpen =
    order.status === SALES_ORDER_STATUS.REQUESTED || order.status === SALES_ORDER_STATUS.APPROVED
  const diff = dayjs(order.desiredArrivalDate).diff(dayjs(today), 'day')
  if (isOpen && diff >= 0) return { text: diff === 0 ? 'D-Day' : `D-${diff}`, isDanger: false }
  return { text: '', isDanger: false }
}

function toInfoFields(order: SalesOrderDetail, today: string): SalesOrderInfoField[] {
  const arrival = toArrivalSub(order, today)
  return [
    { label: '요청 지점', value: order.branchWarehouseName, sub: '', isDanger: false },
    { label: '요청자', value: order.requestedByName, sub: '', isDanger: false },
    { label: '요청일', value: formatDateTime(order.requestedAt), sub: '', isDanger: false },
    {
      label: '도착 희망일',
      value: order.desiredArrivalDate,
      sub: arrival.text,
      isDanger: arrival.isDanger,
    },
    { label: '승인자', value: order.approvedByName || '—', sub: '', isDanger: false },
    {
      label: '담당 창고 (출고)',
      value: order.shippingWarehouseName || '—',
      sub: '',
      isDanger: false,
    },
  ]
}

// 입고 메모: 도착 확인 후에만 내용이 있다
function toArrivalMemo(order: SalesOrderDetail): { text: string; isEmpty: boolean } {
  if (order.status === SALES_ORDER_STATUS.RECEIVED) {
    return order.arrivalMemo
      ? { text: order.arrivalMemo, isEmpty: false }
      : { text: '메모 없음', isEmpty: true }
  }
  if (
    order.status === SALES_ORDER_STATUS.REJECTED ||
    order.status === SALES_ORDER_STATUS.CANCELED
  ) {
    return { text: '입고 없음', isEmpty: true }
  }
  return { text: '지점 도착 확인 후 표시됩니다', isEmpty: true }
}

function toHistoryNote(history: SalesOrderHistory, order: SalesOrderDetail): string {
  if (history.action === 'REQUEST') return '본사 접수'
  if (history.action === SALES_ORDER_ACTION.APPROVE) {
    return `출고 창고: ${order.shippingWarehouseName}, 승인 · 출고 ${formatNumber(order.totalQuantity)}개 (재고 차감)`
  }
  if (history.action === SALES_ORDER_ACTION.RECEIVE) return '도착 확인, 검수 완료'
  return history.reasonCode ? `사유: ${SALES_ORDER_REASON_LABEL[history.reasonCode]}` : ''
}

function toHistoryRow(history: SalesOrderHistory, order: SalesOrderDetail): SalesOrderHistoryRow {
  const hasMemoCard =
    history.action === SALES_ORDER_ACTION.REJECT || history.action === SALES_ORDER_ACTION.CANCEL
  return {
    key: `${history.createdAt}-${history.action}`,
    status: history.newStatus,
    atText: formatDateTime(history.createdAt),
    byText: `${history.actorName}, ${ROLE_LABEL[history.actorRole]}`,
    note: toHistoryNote(history, order),
    memo: hasMemoCard ? history.memo : '',
  }
}

export function useSalesOrderDetailViewModel() {
  // 1. 훅
  const { salesOrderId: idParam = '' } = useParams()
  // 숫자가 아니면 0 → 서버 404 → 본문 404 화면 (useSalesOrderDetail의 throwOnError)
  const salesOrderId = /^[1-9]\d*$/.test(idParam) ? Number(idParam) : 0
  const isBranch = useAuthStore((state) => state.user?.tenancy.type === TENANCY_TYPE.BRANCH)
  const [dialog, setDialog] = useState<SalesOrderDialog>(null)
  const detail = useSalesOrderDetail(salesOrderId)

  // 2. 계산값
  const order = detail.data
  const today = dayjs().format('YYYY-MM-DD')
  const actionButtons = order
    ? ACTION_ORDER.filter((action) => order.actions.includes(action)).map((action) =>
        toActionButton(action, order, isBranch),
      )
    : []
  const arrivalMemo = order ? toArrivalMemo(order) : { text: '', isEmpty: true }
  const isShipped =
    order?.status === SALES_ORDER_STATUS.APPROVED || order?.status === SALES_ORDER_STATUS.RECEIVED

  // 3. 동작
  const pressAction = (action: SalesOrderAction) => {
    if (action === SALES_ORDER_ACTION.CANCEL) setDialog('cancel')
    if (action === SALES_ORDER_ACTION.APPROVE) setDialog('approve')
    if (action === SALES_ORDER_ACTION.REJECT) setDialog('reject')
  }

  return {
    // 상태 (404는 오류 화면이 처리하므로 여기 오지 않는다)
    isLoading: detail.isPending,
    isError: detail.isError,
    errorMessage: isApiError(detail.error)
      ? detail.error.message
      : '발주 요청을 불러오지 못했습니다.',
    retry: () => void detail.refetch(),
    order,

    // 상단
    backHref: isBranch ? ROUTES.branchOrders : ROUTES.salesOrders,
    backLabel: isBranch ? '내 지점 발주 목록으로' : '발주 요청 목록으로',
    breadcrumb: isBranch ? '발주 › 내 지점 발주 요청' : '발주 › 발주 요청',
    orderNumber: order?.orderNumber ?? '',
    status: order?.status,
    isUrgent: order?.isUrgent ?? false,
    isViewOnly: order !== undefined && actionButtons.length === 0,
    actionButtons,
    pressAction,

    // 요청 정보
    infoFields: order ? toInfoFields(order, today) : [],
    infoSummaryText: order
      ? `발주 요청서, ${formatNumber(order.lines.length)}개 라인, 요청 ${formatNumber(order.totalQuantity)}`
      : '',

    // 요청 품목
    lineCountText: formatNumber(order?.lines.length ?? 0),
    lineRows: (order?.lines ?? []).map((line): SalesOrderLineRow => ({
      key: line.lineNumber,
      itemName: line.itemName,
      itemSku: line.itemSku,
      isUrgent: line.isUrgent,
      unit: line.unit,
      quantityText: formatNumber(line.quantity),
      stateText: order ? SALES_ORDER_LINE_STATE_LABEL[order.status] : '',
      status: order?.status ?? SALES_ORDER_STATUS.REQUESTED,
    })),
    requestMemoText: order?.requestMemo || '메모 없음',
    isRequestMemoEmpty: !order?.requestMemo,
    arrivalMemoText: arrivalMemo.text,
    isArrivalMemoEmpty: arrivalMemo.isEmpty,
    requestedTotalText: formatNumber(order?.totalQuantity ?? 0),
    // 승인 = 요청 수량 그대로 출고 (부분 승인 없음)
    approvedTotalText: order && isShipped ? formatNumber(order.totalQuantity) : '—',

    // 변경 이력 (서버는 오래된 순 → 최신이 위로)
    historyRows: order ? [...order.histories].reverse().map((h) => toHistoryRow(h, order)) : [],

    // 모달
    dialog,
    closeDialog: () => setDialog(null),
  }
}
