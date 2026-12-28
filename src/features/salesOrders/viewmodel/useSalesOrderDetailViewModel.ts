import dayjs from 'dayjs'
import { useState } from 'react'
import { useLocation, useParams } from 'react-router'
import {
  isSalesOrderProcessing,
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
import {
  useSalesOrderDetail,
  useSalesOrderProcessingSettled,
} from '@/features/salesOrders/model/salesOrderQueries'
import { useCurrentStocks } from '@/features/stocks/model/stockQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { ROLE_LABEL } from '@/shared/auth/permissions'
import { TENANCY_TYPE } from '@/shared/auth/types'
import { ROUTES } from '@/shared/constants/routes'
import { readBackTo } from '@/shared/lib/navigation/backTo'
import { formatDateTime } from '@/shared/lib/format/date'
import { formatNumber } from '@/shared/lib/format/number'
import { toast } from '@/shared/ui'

// 상세에서 여는 모달. 취소 = 지점 · 본사 공용, 승인 · 반려 = 본사
export type SalesOrderDialog = 'cancel' | 'approve' | 'reject' | null

export type SalesOrderActionButton = {
  action: SalesOrderAction
  label: string
  // primary = 남색, danger = 빨간 글자 흰 버튼, secondary = 흰 버튼
  tone: 'primary' | 'danger' | 'secondary'
  // 값이 있으면 버튼 대신 링크 (도착 확인 → SO-06)
  href: string
  // 승인: 가용 재고가 부족하거나 아직 확인 전이면 끈다 (이유는 title)
  isDisabled: boolean
  disabledReason: string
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
  // 본사 승인 대기 화면만: 출고 창고 가용 재고와 승인 가능 여부
  availableText: string
  // '부족 6' / '충분'
  availableNote: string
  isShort: boolean
  // 라인 상태 색: 비우면 주문 상태 색, ok = 승인 가능, short = 재고 부족, pending = 확인 중
  stateTone: '' | 'ok' | 'short' | 'pending'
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
  approveBlockedReason: string,
): SalesOrderActionButton {
  if (action === SALES_ORDER_ACTION.CANCEL) {
    return {
      action,
      label: isBranch ? '요청 취소' : '취소',
      tone: isBranch ? 'danger' : 'secondary',
      href: '',
      isDisabled: false,
      disabledReason: '',
    }
  }
  if (action === SALES_ORDER_ACTION.REJECT)
    return {
      action,
      label: '거절',
      tone: 'danger',
      href: '',
      isDisabled: false,
      disabledReason: '',
    }
  if (action === SALES_ORDER_ACTION.APPROVE)
    return {
      action,
      label: '승인',
      tone: 'primary',
      href: '',
      isDisabled: approveBlockedReason !== '',
      disabledReason: approveBlockedReason,
    }
  return {
    action,
    label: '도착 확인',
    tone: 'primary',
    href: ROUTES.branchOrderReceive(String(order.id)),
    isDisabled: false,
    disabledReason: '',
  }
}

// 도착 희망일 옆: 도착 완료일 · 지연 D+n · 남은 D-n
function toArrivalSub(order: SalesOrderDetail, today: string): { text: string; isDanger: boolean } {
  if (order.status === SALES_ORDER_STATUS.RECEIVED && order.arrivalDate) {
    return { text: `${dayjs(order.arrivalDate).format('MM-DD')} 도착`, isDanger: false }
  }
  if (order.isOverdue) return { text: `지연 D+${order.overdueDays}`, isDanger: true }
  const isOpen =
    order.status === SALES_ORDER_STATUS.REQUESTED ||
    order.status === SALES_ORDER_STATUS.APPROVED ||
    isSalesOrderProcessing(order.status)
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

const STOCK_APPLY_FAILED_TEXT = '재고를 반영하지 못했습니다. 재고를 확인하고 다시 시도해 주세요'

const PROCESSING_NOTICE: Partial<Record<SalesOrderStatus, string>> = {
  APPROVING: '승인을 처리하고 있습니다. 출고 창고 재고 반영이 끝나면 화면이 자동으로 바뀝니다.',
  RECEIVING: '도착 확인을 처리하고 있습니다. 재고 반영이 끝나면 화면이 자동으로 바뀝니다.',
}

export function useSalesOrderDetailViewModel() {
  // 1. 훅
  const { salesOrderId: idParam = '' } = useParams()
  const location = useLocation()
  // 숫자가 아니면 0 → 서버 404 → 본문 404 화면 (useSalesOrderDetail의 throwOnError)
  const salesOrderId = /^[1-9]\d*$/.test(idParam) ? Number(idParam) : 0
  const isBranch = useAuthStore((state) => state.user?.tenancy.type === TENANCY_TYPE.BRANCH)
  // 다른 화면(대시보드 등)이 넘긴 돌아갈 곳
  const backTo = readBackTo(location.state)
  const [dialog, setDialog] = useState<SalesOrderDialog>(null)
  const detail = useSalesOrderDetail(salesOrderId)
  const order = detail.data
  // 처리 중이던 주문이 이전 상태로 돌아간 경우 (서버가 사유를 주지 않아 고정 문구)
  const [failedOrderId, setFailedOrderId] = useState(0)

  // 처리 중이던 주문이 끝나면 결과를 알린다 (목록, 재고 갱신은 Query 훅에서)
  useSalesOrderProcessingSettled(order, (settled, from, isSucceeded) => {
    if (!isSucceeded) {
      setFailedOrderId(settled.id)
      toast.error(`${settled.orderNumber} ${STOCK_APPLY_FAILED_TEXT}`)
      return
    }
    setFailedOrderId(0)
    toast.success(
      from === SALES_ORDER_STATUS.APPROVING
        ? `${settled.orderNumber} 승인 완료, 출고 창고 재고를 차감했습니다`
        : `${settled.orderNumber} 도착 확인을 완료했습니다`,
    )
  })

  // 본사가 승인 대기 주문을 볼 때만 출고 창고 가용 재고(= 현재고, 예약 없음)를 라인마다 조회한다
  const isStockCheck = !isBranch && order?.status === SALES_ORDER_STATUS.REQUESTED
  const stocks = useCurrentStocks(
    (order?.lines ?? []).map((line) => line.itemId),
    order?.shippingWarehouseId ?? 0,
    isStockCheck,
  )

  // 2. 계산값
  const today = dayjs().format('YYYY-MM-DD')
  const isStockLoading = isStockCheck && stocks.some((stock) => stock.isPending)
  const isStockError = isStockCheck && stocks.some((stock) => stock.isError)
  const availableOf = (index: number) => stocks[index]?.data?.currentQuantity
  const shortLineCount = isStockCheck
    ? (order?.lines ?? []).filter((line, index) => {
        const available = availableOf(index)
        return available !== undefined && available < line.quantity
      }).length
    : 0
  // 부분 승인은 없어서 한 라인이라도 부족하면 승인할 수 없다 (최종 판단은 서버)
  const approveBlockedReason = !isStockCheck
    ? ''
    : isStockLoading
      ? '가용 재고를 확인하는 중입니다'
      : isStockError
        ? '가용 재고를 불러오지 못했습니다. 새로고침 후 다시 시도하세요'
        : shortLineCount > 0
          ? '가용 재고가 요청 수량보다 부족한 라인이 있습니다'
          : ''
  const stockCheckedAt = Math.max(0, ...stocks.map((stock) => stock.dataUpdatedAt))
  const actionButtons = order
    ? ACTION_ORDER.filter((action) => order.actions.includes(action)).map((action) =>
        toActionButton(action, order, isBranch, approveBlockedReason),
      )
    : []
  const canApprove = order?.actions.includes(SALES_ORDER_ACTION.APPROVE) ?? false
  const arrivalMemo = order ? toArrivalMemo(order) : { text: '', isEmpty: true }
  // 도착 처리 중도 이미 출고된 주문이다
  const isShipped =
    order?.status === SALES_ORDER_STATUS.APPROVED ||
    order?.status === SALES_ORDER_STATUS.RECEIVING ||
    order?.status === SALES_ORDER_STATUS.RECEIVED
  const processingNotice = order ? (PROCESSING_NOTICE[order.status] ?? '') : ''
  const isStockApplyFailed =
    order !== undefined && failedOrderId === order.id && !isSalesOrderProcessing(order.status)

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
    // 대시보드 등에서 들어왔으면 '←'는 그 화면으로, 아니면 목록으로
    backHref: backTo ?? (isBranch ? ROUTES.branchOrders : ROUTES.salesOrders),
    backLabel: backTo ? '이전 화면으로' : isBranch ? '내 지점 발주 목록으로' : '발주 요청 목록으로',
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
    lineRows: (order?.lines ?? []).map((line, index): SalesOrderLineRow => {
      const available = availableOf(index)
      const isShort = available !== undefined && available < line.quantity
      const base = {
        key: line.lineNumber,
        itemName: line.itemName,
        itemSku: line.itemSku,
        isUrgent: line.isUrgent,
        unit: line.unit,
        quantityText: formatNumber(line.quantity),
        status: order?.status ?? SALES_ORDER_STATUS.REQUESTED,
        isShort,
      }
      if (!isStockCheck) {
        return {
          ...base,
          stateText: order ? SALES_ORDER_LINE_STATE_LABEL[order.status] : '',
          availableText: '',
          availableNote: '',
          stateTone: '',
        }
      }
      // 본사 승인 대기: 가용 재고와 비교해 승인 가능 / 재고 부족
      if (available === undefined) {
        const isFailed = stocks[index]?.isError ?? false
        return {
          ...base,
          stateText: isFailed ? '조회 실패' : '확인 중',
          availableText: '—',
          availableNote: '',
          stateTone: 'pending',
        }
      }
      return {
        ...base,
        stateText: isShort ? '재고 부족' : '승인 가능',
        availableText: formatNumber(available),
        availableNote: isShort ? `부족 ${formatNumber(line.quantity - available)}` : '충분',
        stateTone: isShort ? 'short' : 'ok',
      }
    }),
    // 가용 재고 열 (본사 승인 대기만)
    showAvailable: isStockCheck,
    stockNote: order
      ? `가용 재고 = 담당 창고(${order.shippingWarehouseName}) 기준${
          stockCheckedAt > 0 ? `, ${dayjs(stockCheckedAt).format('HH:mm')} 조회` : ''
        }`
      : '',
    isStockRefreshing: stocks.some((stock) => stock.isFetching),
    refreshStock: () => stocks.forEach((stock) => void stock.refetch()),
    shortageTotalText: isStockCheck ? `${formatNumber(shortLineCount)}건` : '—',
    isShortageTotalDanger: shortLineCount > 0,
    // 상단 안내: 승인할 수 있는 사람에게만 (조회 전용 HQ_STAFF는 표만 본다)
    approveBlockedNotice:
      canApprove && shortLineCount > 0 ? '가용 재고 부족 라인이 있어 승인할 수 없습니다' : '',
    // 처리 중이면 자동 갱신 안내, 처리에 실패해 돌아왔으면 재시도 안내
    processingNotice,
    stockApplyFailedNotice: isStockApplyFailed ? STOCK_APPLY_FAILED_TEXT : '',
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
