import dayjs from 'dayjs'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  FIELD_OUTBOUND_PERIOD,
  FIELD_OUTBOUND_PERIOD_LABEL,
  FIELD_OUTBOUND_REASON_LABEL,
  FIELD_OUTBOUND_REASON_TONE,
  LOW_STOCK_STATUS,
  type FieldOutboundPeriod,
} from '@/features/dashboard/model/dashboard.constants'
import {
  useBranchFieldOutbounds,
  useBranchLowStocks,
} from '@/features/dashboard/model/dashboardQueries'
import {
  SALES_ORDER_ACTIVE_STATUSES,
  SALES_ORDER_APPROVED_GROUP,
  useSalesOrderList,
  useSalesOrderOverview,
  widestSalesOrderRange,
  type BranchOrderCreateState,
  type SalesOrderStatus,
} from '@/features/salesOrders'
import { STOCK_MOVEMENT_TYPE, STOCK_STATUS_FILTER } from '@/features/stocks'
import { useMyWarehouse } from '@/features/warehouses'
import { isApiError } from '@/shared/api/apiError'
import { usePermission } from '@/shared/auth/usePermission'
import { ROUTES } from '@/shared/constants/routes'
import { withBackTo, type BackToState } from '@/shared/lib/navigation/backTo'
import { formatDate } from '@/shared/lib/format/date'
import { formatNumber } from '@/shared/lib/format/number'

// 카드 색: 값이 0보다 클 때만 테두리 · 숫자에 색 (warning = 주황, danger = 빨강, info = 파랑)
export type BranchKpiTone = 'default' | 'warning' | 'danger' | 'info'

export type BranchKpiCard = {
  key: 'todayOutbound' | 'lowStock' | 'outOfStock' | 'activeOrder' | 'awaitingArrival'
  label: string
  valueText: string
  unit: string
  href: string
  // 카드 아래 '어디로 가는지' 안내
  linkText: string
  tone: BranchKpiTone
  isHighlighted: boolean
}

export type FieldOutboundTab = {
  period: FieldOutboundPeriod
  label: string
  countText: string
  isSelected: boolean
}

export type FieldOutboundRow = {
  id: number
  dateText: string
  timeText: string
  itemName: string
  itemSku: string
  quantityText: string
  unit: string
  reasonLabel: string
  reasonTone: (typeof FIELD_OUTBOUND_REASON_TONE)[keyof typeof FIELD_OUTBOUND_REASON_TONE]
  // 사유 배지에 마우스를 올리면 보이는 메모 (없으면 '')
  memo: string
  workOrderNumber: string
  // 처리자는 두 줄 (사번 / 이름)
  actorEmployeeNumber: string
  actorName: string
  // 금액을 볼 수 없는 역할이면 ''
  amountText: string
}

export type LowStockRow = {
  stockId: number
  itemName: string
  itemSku: string
  currentText: string
  safetyText: string
  isOutOfStock: boolean
  weekOutboundText: string
  isSelected: boolean
}

export type BranchOrderRow = {
  id: number
  orderNumber: string
  href: string
  status: SalesOrderStatus
  lineCountText: string
  totalQuantityText: string
  desiredArrivalText: string
  // 'D-2', 'D-day', 'D+2' (지났으면 isLate)
  ddayText: string
  isLate: boolean
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
// 진행 중 발주는 많지 않아 한 번에 받는다 (서버 최대 50)
const ORDER_LIST_SIZE = 50

// 값이 아직 없으면 '-'
function countText(value: number | undefined): string {
  return value === undefined ? '-' : formatNumber(value)
}

function withQuery(path: string, query: Record<string, string>): string {
  return `${path}?${new URLSearchParams(query).toString()}`
}

// 도착 희망일까지 남은 날 (오늘 기준). 지났으면 D+n
function toDday(desiredArrivalDate: string): { text: string; isLate: boolean } {
  const diff = dayjs(desiredArrivalDate).startOf('day').diff(dayjs().startOf('day'), 'day')
  if (diff === 0) return { text: 'D-day', isLate: false }
  return diff > 0 ? { text: `D-${diff}`, isLate: false } : { text: `D+${-diff}`, isLate: true }
}

function errorMessageOf(error: unknown, fallback: string): string {
  return isApiError(error) ? error.message : fallback
}

// DA-02 지점 대시보드. 전용 KPI API 없이 DA-04 · DA-05 · 발주 목록 · 발주 KPI를 조합한다
export function useBranchDashboardViewModel() {
  // 1. 훅
  const navigate = useNavigate()
  const canCreateOrder = usePermission('branchOrder.create')
  const [period, setPeriod] = useState<FieldOutboundPeriod>(FIELD_OUTBOUND_PERIOD.TODAY)
  // 부족 재고에서 고른 재고 행 (처음엔 선택 없음)
  const [pickedStockIds, setPickedStockIds] = useState<number[]>([])

  const myWarehouse = useMyWarehouse(true)
  const fieldOutbounds = useBranchFieldOutbounds(period)
  const lowStocks = useBranchLowStocks()
  // 진행 중 발주가 90일보다 오래됐을 수 있어 서버 최대 기간(365일)으로 받는다
  const orderRange = widestSalesOrderRange()
  const orderList = useSalesOrderList({
    statuses: [...SALES_ORDER_ACTIVE_STATUSES],
    from: orderRange.from,
    to: orderRange.to,
    sort: 'desiredArrivalDate,asc',
    page: 0,
    size: ORDER_LIST_SIZE,
  })
  // 지점 역할은 서버가 토큰의 지점으로 집계한다
  const orderOverview = useSalesOrderOverview({})

  // 2. 계산값
  const outbound = fieldOutbounds.data
  const low = lowStocks.data
  const overview = orderOverview.data
  const today = dayjs()

  // 링크 (발주 목록은 365일로 열어야 KPI 숫자와 맞는다)
  const orderRangeQuery = { from: orderRange.from, to: orderRange.to }
  const fieldOutboundHistoryHref = withQuery(ROUTES.inventoryMovements, {
    type: STOCK_MOVEMENT_TYPE.FIELD_OUTBOUND,
  })
  const lowStockHref = withQuery(ROUTES.inventory, { status: STOCK_STATUS_FILTER.LOW })
  const activeOrderHref = withQuery(ROUTES.branchOrders, {
    status: SALES_ORDER_ACTIVE_STATUSES.join(','),
    ...orderRangeQuery,
  })

  const kpiCards: BranchKpiCard[] = [
    {
      key: 'todayOutbound',
      label: '오늘 출고',
      valueText: countText(outbound?.kpi.todayWorkOrderCount),
      unit: '건',
      href: fieldOutboundHistoryHref,
      linkText: '출고 이력 보기',
      tone: 'default',
      isHighlighted: false,
    },
    {
      key: 'lowStock',
      label: '부족 재고',
      valueText: countText(low?.lowStockCount),
      unit: 'SKU',
      // TODO(지석): 부족 + 무재고 동시 필터는 IV-01 다중 상태 지원 후 변경 (백엔드 협의)
      href: lowStockHref,
      linkText: '부족 재고 보기',
      tone: 'warning',
      isHighlighted: (low?.lowStockCount ?? 0) > 0,
    },
    {
      key: 'outOfStock',
      label: '무재고',
      valueText: countText(low?.outOfStockCount),
      unit: 'SKU',
      href: withQuery(ROUTES.inventory, { status: STOCK_STATUS_FILTER.OUT_OF_STOCK }),
      linkText: '무재고 보기',
      tone: 'danger',
      isHighlighted: (low?.outOfStockCount ?? 0) > 0,
    },
    {
      key: 'activeOrder',
      label: '진행 중 발주',
      valueText: countText(overview?.activeCount),
      unit: '건',
      href: activeOrderHref,
      linkText: '진행 중 발주 보기',
      tone: 'default',
      isHighlighted: false,
    },
    {
      key: 'awaitingArrival',
      label: '도착 대기',
      valueText: countText(overview?.approvedCount),
      unit: '건',
      href: withQuery(ROUTES.branchOrders, {
        // 서버가 도착 처리 중을 도착 대기에 합쳐 센다
        status: SALES_ORDER_APPROVED_GROUP.join(','),
        ...orderRangeQuery,
      }),
      linkText: '도착 대기 보기',
      tone: 'info',
      isHighlighted: (overview?.approvedCount ?? 0) > 0,
    },
  ]

  // 출고 내역 (탭 숫자 = 작업번호 기준 건수)
  const outboundTabs: FieldOutboundTab[] = [
    {
      period: FIELD_OUTBOUND_PERIOD.TODAY,
      label: FIELD_OUTBOUND_PERIOD_LABEL.TODAY,
      countText: countText(outbound?.kpi.todayWorkOrderCount),
      isSelected: period === FIELD_OUTBOUND_PERIOD.TODAY,
    },
    {
      period: FIELD_OUTBOUND_PERIOD.LAST_7_DAYS,
      label: FIELD_OUTBOUND_PERIOD_LABEL.LAST_7_DAYS,
      countText: countText(outbound?.kpi.last7DaysWorkOrderCount),
      isSelected: period === FIELD_OUTBOUND_PERIOD.LAST_7_DAYS,
    },
  ]
  const outboundRows: FieldOutboundRow[] = (outbound?.movements ?? []).map((movement) => ({
    id: movement.movementId,
    dateText: formatDate(movement.createdAt),
    timeText: dayjs(movement.createdAt).format('HH:mm'),
    itemName: movement.itemName,
    itemSku: movement.itemSku,
    quantityText: formatNumber(movement.quantity),
    unit: movement.unit,
    reasonLabel: FIELD_OUTBOUND_REASON_LABEL[movement.reason],
    reasonTone: FIELD_OUTBOUND_REASON_TONE[movement.reason],
    memo: movement.memo,
    workOrderNumber: movement.workOrderNumber,
    actorEmployeeNumber: movement.actorEmployeeNumber,
    actorName: movement.actorName,
    amountText: movement.amount === null ? '' : formatNumber(movement.amount),
  }))
  // 금액은 서버가 볼 수 있는 역할에만 준다 (BRANCH_STAFF는 null)
  const isAmountVisible = outbound !== undefined && outbound.summary.totalAmount !== null

  // 부족 재고 (새로고침으로 사라진 행은 선택에서 뺀다)
  const lowItems = low?.items ?? []
  const selectedItems = lowItems.filter((item) => pickedStockIds.includes(item.stockId))
  const lowStockRows: LowStockRow[] = lowItems.map((item) => ({
    stockId: item.stockId,
    itemName: item.itemName,
    itemSku: item.itemSku,
    currentText: formatNumber(item.currentQuantity),
    safetyText: formatNumber(item.safetyQuantity),
    isOutOfStock: item.status === LOW_STOCK_STATUS.OUT_OF_STOCK,
    weekOutboundText: formatNumber(item.last7DaysOutboundQuantity),
    isSelected: pickedStockIds.includes(item.stockId),
  }))
  const isAllLowSelected = lowItems.length > 0 && selectedItems.length === lowItems.length

  // 발주 현황
  const branchOrderRows: BranchOrderRow[] = (orderList.data?.orders ?? []).map((order) => {
    const dday = toDday(order.desiredArrivalDate)
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      href: ROUTES.branchOrderDetail(String(order.id)),
      status: order.status,
      lineCountText: formatNumber(order.lineCount),
      totalQuantityText: formatNumber(order.totalQuantity),
      desiredArrivalText: formatDate(order.desiredArrivalDate),
      ddayText: dday.text,
      isLate: dday.isLate,
    }
  })

  // 마지막 업데이트 = 네 API를 마지막으로 받은 시각
  const updatedAt = Math.max(
    fieldOutbounds.dataUpdatedAt,
    lowStocks.dataUpdatedAt,
    orderList.dataUpdatedAt,
    orderOverview.dataUpdatedAt,
  )
  const isRefreshing =
    fieldOutbounds.isFetching ||
    lowStocks.isFetching ||
    orderList.isFetching ||
    orderOverview.isFetching

  // 3. 동작
  const toggleLowStock = (stockId: number) =>
    setPickedStockIds((ids) =>
      ids.includes(stockId) ? ids.filter((id) => id !== stockId) : [...ids, stockId],
    )

  const requestOrder = () => {
    if (selectedItems.length === 0) return
    const state: BranchOrderCreateState & BackToState = {
      ...withBackTo(ROUTES.dashboard),
      prefillItems: selectedItems.map((item) => ({
        itemId: item.itemId,
        sku: item.itemSku,
        name: item.itemName,
        unit: item.unit,
        currentQuantity: item.currentQuantity,
        safetyQuantity: item.safetyQuantity,
      })),
    }
    navigate(ROUTES.branchOrderCreate, { state })
  }

  return {
    // 헤더
    branchName: myWarehouse.data?.name ?? '',
    basisDateText: `${today.format('YYYY-MM-DD')} (${WEEKDAYS[today.day()]}) 기준`,
    updatedText: updatedAt > 0 ? dayjs(updatedAt).format('HH:mm') : '',
    isRefreshing,
    refresh: () => {
      void fieldOutbounds.refetch()
      void lowStocks.refetch()
      void orderList.refetch()
      void orderOverview.refetch()
    },
    canCreateOrder,
    createOrderHref: ROUTES.branchOrderCreate,
    // 대시보드에서 연 화면의 '취소' · '←'가 대시보드로 돌아오게 넘기는 라우터 state
    backToDashboardState: withBackTo(ROUTES.dashboard),

    // KPI
    kpiCards,

    // 출고 내역
    outboundTabs,
    selectPeriod: setPeriod,
    outboundRows,
    isAmountVisible,
    hasMoreOutbounds: outbound?.hasMore ?? false,
    fieldOutboundHistoryHref,
    isOutboundLoading: fieldOutbounds.isPending,
    isOutboundError: fieldOutbounds.isError,
    outboundErrorMessage: errorMessageOf(fieldOutbounds.error, '출고 내역을 불러오지 못했습니다.'),
    retryOutbounds: () => void fieldOutbounds.refetch(),

    // 부족 재고
    lowStockRows,
    selectedLowCount: selectedItems.length,
    isAllLowSelected,
    canRequestOrder: canCreateOrder && selectedItems.length > 0,
    toggleLowStock,
    toggleAllLowStocks: () =>
      setPickedStockIds(isAllLowSelected ? [] : lowItems.map((item) => item.stockId)),
    requestOrder,
    // 카드 아래 '재고 조회 ›'는 필터 없이 전체 재고
    stockListHref: ROUTES.inventory,
    isLowStockLoading: lowStocks.isPending,
    isLowStockError: lowStocks.isError,
    lowStockErrorMessage: errorMessageOf(lowStocks.error, '부족 재고를 불러오지 못했습니다.'),
    retryLowStocks: () => void lowStocks.refetch(),

    // 발주 현황
    activeOrderCountText: countText(overview?.activeCount),
    branchOrderRows,
    branchOrdersHref: activeOrderHref,
    isOrderLoading: orderList.isPending,
    isOrderError: orderList.isError,
    orderErrorMessage: errorMessageOf(orderList.error, '발주 현황을 불러오지 못했습니다.'),
    retryOrders: () => void orderList.refetch(),
  }
}
