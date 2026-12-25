import dayjs from 'dayjs'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import {
  isPurchaseOrderProcessing,
  PURCHASE_ORDER_HISTORY_LABEL,
  PURCHASE_ORDER_RECEIPT_REJECTED_LABEL,
  PURCHASE_ORDER_SOON_DAYS,
  PURCHASE_ORDER_STATUS,
  PURCHASE_ORDER_STEP_LABEL,
  type PurchaseOrderStatus,
} from '@/features/purchaseOrders/model/purchaseOrder.constants'
import type {
  PurchaseOrderActor,
  PurchaseOrderDetail,
  PurchaseOrderHistory,
} from '@/features/purchaseOrders/model/purchaseOrder.types'
import {
  useConfirmPurchaseOrder,
  usePurchaseOrderDetail,
  usePurchaseOrderReceiptSettled,
} from '@/features/purchaseOrders/model/purchaseOrderQueries'
import { isApiError } from '@/shared/api/apiError'
import { ROLE_LABEL } from '@/shared/auth/permissions'
import { usePermission } from '@/shared/auth/usePermission'
import { ROUTES } from '@/shared/constants/routes'
import { formatDateTime } from '@/shared/lib/format/date'
import { formatNumber, formatWon } from '@/shared/lib/format/number'
import { toast } from '@/shared/ui'

export type PurchaseOrderDialog = 'confirm' | 'receive' | 'cancel' | null

export type PurchaseOrderInfoField = {
  label: string
  value: string
  sub: string
  isEmphasis?: boolean
  isDanger?: boolean
}

export type PurchaseOrderLineRow = {
  key: number
  itemName: string
  itemSku: string
  unit: string
  quantityText: string
  stockText: string
  isStockFailed: boolean
  priceText: string
  amountText: string
}

export type PurchaseOrderHistoryRow = {
  key: number
  status: PurchaseOrderStatus
  label: string
  atText: string
  byText: string
  // 취소, 입고 거절 이력에만 사유 카드
  memo: string
}

// 확정 시 다시 검증하는 참조가 바뀐 경우 (취소 후 재등록 안내)
const CONFIRM_REVALIDATION_CODES = [
  'VENDOR_INACTIVE',
  'WAREHOUSE_INACTIVE',
  'ITEM_INACTIVE',
  'EXPECTED_ARRIVAL_DATE_PASSED',
]

function toActorText(actor: PurchaseOrderActor): string {
  if (!actor.name) return '—'
  return actor.role ? `${actor.name}, ${ROLE_LABEL[actor.role]}` : actor.name
}

// 도착 희망일 옆 보조 문구: 지연 D+n, 7일 이내 D-n, 입고일
function toEtaSub(order: PurchaseOrderDetail, today: string): { text: string; isLate: boolean } {
  if (order.status === PURCHASE_ORDER_STATUS.RECEIVED && order.receiptDate) {
    return { text: `${dayjs(order.receiptDate).format('MM-DD')} 입고`, isLate: false }
  }
  const diff = dayjs(order.expectedArrivalDate).diff(dayjs(today), 'day')
  if (order.isOverdue) return { text: `지연 D+${Math.abs(diff)}`, isLate: true }
  const isOpen =
    order.status === PURCHASE_ORDER_STATUS.DRAFT ||
    order.status === PURCHASE_ORDER_STATUS.CONFIRMED ||
    order.status === PURCHASE_ORDER_STATUS.RECEIVING
  if (isOpen && diff >= 0 && diff <= PURCHASE_ORDER_SOON_DAYS) {
    return { text: diff === 0 ? 'D-Day' : `D-${diff}`, isLate: false }
  }
  return { text: '', isLate: false }
}

function toInfoFields(order: PurchaseOrderDetail, today: string): PurchaseOrderInfoField[] {
  const isCanceled = order.status === PURCHASE_ORDER_STATUS.CANCELED
  const eta = toEtaSub(order, today)
  return [
    { label: '공급사', value: order.vendorName, sub: order.vendorCode },
    { label: '납품 창고', value: order.warehouseName, sub: '' },
    { label: '등록일', value: formatDateTime(order.createdAt), sub: '' },
    {
      label: '도착 희망일',
      // 취소된 주문의 예정일은 표시하지 않는다
      value: isCanceled ? '—' : order.expectedArrivalDate,
      sub: isCanceled ? '' : eta.text,
      isDanger: eta.isLate,
    },
    {
      label: '확정자',
      value: order.confirmedBy.name ?? '—',
      sub: order.confirmedBy.role ? ROLE_LABEL[order.confirmedBy.role] : '',
    },
    {
      label: '등록자',
      value: order.createdBy.name ?? '—',
      sub: order.createdBy.role ? ROLE_LABEL[order.createdBy.role] : '',
    },
    { label: '진행 단계', value: PURCHASE_ORDER_STEP_LABEL[order.status], sub: '' },
    {
      label: '총 금액 (VAT 별도)',
      value: formatWon(order.totalAmount),
      sub: '',
      isEmphasis: true,
    },
  ]
}

function toLineRows(order: PurchaseOrderDetail): PurchaseOrderLineRow[] {
  return order.lines.map((line) => ({
    key: line.lineNumber,
    itemName: line.itemName,
    itemSku: line.itemSku,
    unit: line.unit,
    quantityText: formatNumber(line.quantity),
    // 재고 조회가 실패하면 재고 칸만 실패로
    stockText:
      order.isStockUnavailable || line.currentQuantity === null
        ? '조회 실패'
        : formatNumber(line.currentQuantity),
    isStockFailed: order.isStockUnavailable || line.currentQuantity === null,
    priceText: formatNumber(line.unitPrice),
    amountText: formatWon(line.lineAmount),
  }))
}

// 입고 메모: 입고 전이면 안내, 입고 후 메모가 없으면 "메모 없음"
function toReceiptMemo(order: PurchaseOrderDetail): { text: string; isEmpty: boolean } {
  if (order.status !== PURCHASE_ORDER_STATUS.RECEIVED) {
    return { text: '입고 처리 후 표시됩니다', isEmpty: true }
  }
  if (!order.receiptMemo) return { text: '메모 없음', isEmpty: true }
  return { text: order.receiptMemo, isEmpty: false }
}

// 변경 이력 (최신순). RECEIVING 바로 다음(더 최근)의 CONFIRMED는 확정이 아니라 입고 거절이다
// 거절 사유는 서버가 마지막 거절 사유만 주므로 가장 최근 거절에만 붙인다
function toHistoryRows(order: PurchaseOrderDetail): PurchaseOrderHistoryRow[] {
  const isRejection = (history: PurchaseOrderHistory, index: number) =>
    history.status === PURCHASE_ORDER_STATUS.CONFIRMED &&
    order.histories[index + 1]?.status === PURCHASE_ORDER_STATUS.RECEIVING
  const latestRejectionIndex = order.histories.findIndex(isRejection)
  return order.histories.map((history, index): PurchaseOrderHistoryRow => {
    const isRejected = isRejection(history, index)
    return {
      key: history.id,
      status: history.status,
      label: isRejected
        ? PURCHASE_ORDER_RECEIPT_REJECTED_LABEL
        : PURCHASE_ORDER_HISTORY_LABEL[history.status],
      atText: formatDateTime(history.createdAt),
      byText: toActorText(history.actor),
      memo:
        history.status === PURCHASE_ORDER_STATUS.CANCELED
          ? (order.cancelReason ?? '')
          : isRejected && index === latestRejectionIndex
            ? (order.receiptFailureReason ?? '')
            : '',
    }
  })
}

export function usePurchaseOrderDetailViewModel() {
  // 1. 훅
  const navigate = useNavigate()
  const { purchaseOrderId: idParam = '' } = useParams()
  const purchaseOrderId = /^[1-9]\d*$/.test(idParam) ? Number(idParam) : 0
  const [dialog, setDialog] = useState<PurchaseOrderDialog>(null)

  // 확정은 등록과 같은 권한 (본사 전 역할)
  const canConfirm = usePermission('po.create')
  const canReceive = usePermission('po.receive')
  const canCancel = usePermission('po.cancel')

  const detail = usePurchaseOrderDetail(purchaseOrderId)
  const confirmOrder = useConfirmPurchaseOrder()

  // 입고 처리 중이던 주문이 끝나면 결과를 알린다 (목록, 재고 갱신은 Query 훅에서)
  usePurchaseOrderReceiptSettled(detail.data, (settled, isReceived) => {
    if (isReceived) {
      toast.success(`${settled.orderNumber} 입고 완료`)
      return
    }
    const reason = settled.receiptFailureReason
    toast.error(`${settled.orderNumber} 입고가 거절되었습니다${reason ? `. ${reason}` : ''}`)
  })

  // 2. 계산값
  const order = detail.data
  const today = dayjs().format('YYYY-MM-DD')
  const status = order?.status
  const isDraft = status === PURCHASE_ORDER_STATUS.DRAFT
  const isConfirmed = status === PURCHASE_ORDER_STATUS.CONFIRMED
  const isProcessing = status !== undefined && isPurchaseOrderProcessing(status)
  // 입고가 거절돼 확정으로 돌아온 주문 (다시 입고 처리할 수 있다)
  const receiptFailureReason = isConfirmed ? (order?.receiptFailureReason ?? '') : ''
  const isNotFound =
    purchaseOrderId === 0 || (isApiError(detail.error) && detail.error.status === 404)
  const receiptMemo = order ? toReceiptMemo(order) : { text: '', isEmpty: true }
  // 단위가 섞여 서버 합계가 없으면(null) 라인 수량을 더해 보여 준다
  const totalQuantityText =
    order === undefined
      ? '-'
      : formatNumber(
          order.totalQuantity ?? order.lines.reduce((sum, line) => sum + line.quantity, 0),
        )

  // 3. 동작
  const closeDialog = () => setDialog(null)

  const confirm = () => {
    if (!order || confirmOrder.isPending) return
    confirmOrder.mutate(order.id, {
      // 확정 후에는 목록으로
      onSuccess: (summary) => {
        toast.success(`${summary.orderNumber} 확정 완료`)
        void navigate(ROUTES.purchaseOrders)
      },
      onError: (error) => {
        setDialog(null)
        if (!isApiError(error)) {
          toast.error('구매 주문을 확정하지 못했습니다.')
          return
        }
        // 등록 이후 참조가 바뀌어 확정 불가 → 취소 후 재등록 안내
        if (CONFIRM_REVALIDATION_CODES.includes(error.code)) {
          toast.error(`${error.message.replace(/\.$/, '')}. 주문을 취소한 뒤 다시 등록해 주세요.`)
          return
        }
        toast.error(error.message)
        void detail.refetch()
      },
    })
  }

  return {
    // 상태
    isLoading: detail.isPending && purchaseOrderId !== 0,
    isNotFound,
    isError: detail.isError && !isNotFound,
    errorMessage: isApiError(detail.error)
      ? detail.error.message
      : '구매 주문을 불러오지 못했습니다.',
    retry: () => void detail.refetch(),
    listHref: ROUTES.purchaseOrders,
    order,

    // 상단
    orderNumber: order?.orderNumber ?? '',
    status,
    // DRAFT: 확정,취소 / CONFIRMED: 입고 처리,취소 / 그 외(입고 처리 중 포함): 없음
    canConfirmAction: isDraft && canConfirm,
    canReceiveAction: isConfirmed && canReceive,
    canCancelAction: (isDraft || isConfirmed) && canCancel,

    // 처리 중이면 자동으로 다시 조회한다는 안내, 입고가 거절됐으면 사유
    processingNotice: isProcessing
      ? '입고를 처리하고 있습니다. 재고 반영이 끝나면 화면이 자동으로 바뀝니다.'
      : '',
    receiptFailureNotice: receiptFailureReason
      ? `입고가 거절되었습니다. ${receiptFailureReason}`
      : '',

    // 주문 정보
    lastUpdatedText: order ? formatDateTime(order.updatedAt) : '',
    infoFields: order ? toInfoFields(order, today) : [],

    // 주문 품목
    lineCountText: formatNumber(order?.lines.length ?? 0),
    lineStateText: status ? PURCHASE_ORDER_STEP_LABEL[status] : '',
    lineRows: order ? toLineRows(order) : [],
    isStockUnavailable: order?.isStockUnavailable ?? false,
    totalQuantityText,
    totalAmountText: formatWon(order?.totalAmount ?? 0),
    requestMemoText: order?.memo || '메모 없음',
    isRequestMemoEmpty: !order?.memo,
    receiptMemoText: receiptMemo.text,
    isReceiptMemoEmpty: receiptMemo.isEmpty,

    // 변경 이력 (최신순)
    historyRows: order ? toHistoryRows(order) : [],

    // 확인 창,모달
    dialog,
    openDialog: (next: Exclude<PurchaseOrderDialog, null>) => setDialog(next),
    closeDialog,
    confirm,
    isConfirming: confirmOrder.isPending,
  }
}
