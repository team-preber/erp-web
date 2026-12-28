import dayjs from 'dayjs'
import { useState } from 'react'
import { PENDING_ORDER_DEFAULT_PAGE_SIZE } from '@/features/dashboard/model/dashboard.constants'
import type {
  DashboardOverview,
  PendingOrder,
  PendingOrderType,
} from '@/features/dashboard/model/dashboard.types'
import {
  useDashboardOverview,
  usePendingOrders,
  useRecentActivity,
} from '@/features/dashboard/model/dashboardQueries'
import { usePermission } from '@/shared/auth/usePermission'
import { ROUTES } from '@/shared/constants/routes'
import { withBackTo } from '@/shared/lib/navigation/backTo'
import { formatDateTime } from '@/shared/lib/format/date'
import { formatNumber } from '@/shared/lib/format/number'

export type KpiFlagTone = 'warning' | 'danger'

export type DashboardKpiCard = {
  key: string
  label: string
  valueText: string
  unit: string
  // 그 서비스 조회 실패로 값이 없을 때
  isUnavailable: boolean
  linkText: string
  href: string
  flagTone: KpiFlagTone | null
  extraText: string
}

export type PendingTab = {
  type: PendingOrderType
  label: string
  countText: string
  isSelected: boolean
}

export type PendingRow = {
  id: number
  orderNumber: string
  branchName: string
  dateText: string
  badgeText: string
  badgeTone: KpiFlagTone
  href: string
  // 승인 대기 탭에서 승인 권한이 있을 때만. 누르면 발주 상세로
  canApprove: boolean
}

export type ActivityBar = {
  date: string
  dayLabel: string
  inbound: number
  outbound: number
}

const DATE_FORMAT = 'YYYY-MM-DD'
const RECENT_ADJUST_DAYS = 7

const PENDING_LABEL: Record<PendingOrderType, string> = {
  REQUESTED: '승인 대기',
  OVERDUE: '도착 지연',
}

const PENDING_EMPTY_TEXT: Record<PendingOrderType, string> = {
  REQUESTED: '승인을 기다리는 발주가 없습니다',
  OVERDUE: '도착 희망일이 지난 발주가 없습니다',
}

const OVERVIEW_FIELDS: readonly (keyof DashboardOverview)[] = [
  'totalSkuCount',
  'lowStockCount',
  'outOfStockCount',
  'recentAdjustmentCount',
  'poDraftCount',
  'poConfirmedCount',
  'poOverdueCount',
  'soRequestedCount',
  'soApprovedCount',
  'soOverdueCount',
]

function countText(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : formatNumber(value)
}

// 1 이상이면 확인 표시
function flagIf(value: number | null | undefined, tone: KpiFlagTone): KpiFlagTone | null {
  return value !== null && value !== undefined && value > 0 ? tone : null
}

function daysSince(date: string, today: dayjs.Dayjs): number {
  return Math.max(0, today.diff(dayjs(date).startOf('day'), 'day'))
}

function waitText(days: number): string {
  return days === 0 ? '오늘 요청' : `${days}일 대기`
}

function toPendingRow(
  order: PendingOrder,
  type: PendingOrderType,
  today: dayjs.Dayjs,
  canApprove: boolean,
): PendingRow {
  const isRequested = type === 'REQUESTED'
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    branchName: order.branchName,
    dateText: dayjs(isRequested ? order.requestedAt : order.desiredArrivalDate).format('MM/DD'),
    badgeText: isRequested
      ? waitText(daysSince(order.requestedAt, today))
      : `희망일 +${daysSince(order.desiredArrivalDate, today)}일`,
    badgeTone: isRequested ? 'warning' : 'danger',
    href: ROUTES.soDetail(String(order.id)),
    canApprove: isRequested && canApprove,
  }
}

function toKpiCards(overview: DashboardOverview | undefined, today: dayjs.Dayjs) {
  const value = (key: keyof DashboardOverview) => overview?.[key]
  const card = (
    key: keyof DashboardOverview,
    rest: Omit<DashboardKpiCard, 'key' | 'valueText' | 'isUnavailable' | 'extraText'> & {
      extraText?: string
    },
  ): DashboardKpiCard => ({
    key,
    valueText: countText(value(key)),
    isUnavailable: overview !== undefined && value(key) === null,
    extraText: '',
    ...rest,
  })
  const poOverdue = value('poOverdueCount')
  const adjustFrom = today.subtract(RECENT_ADJUST_DAYS - 1, 'day').format(DATE_FORMAT)

  return [
    card('totalSkuCount', {
      label: '총 SKU',
      unit: 'SKU',
      linkText: '부품 마스터',
      href: `${ROUTES.items}?status=active`,
      flagTone: null,
    }),
    card('lowStockCount', {
      label: '부족 재고',
      unit: '건',
      linkText: '부족 재고 보기',
      href: `${ROUTES.inventory}?status=LOW`,
      flagTone: flagIf(value('lowStockCount'), 'warning'),
    }),
    card('outOfStockCount', {
      label: '무재고',
      unit: '건',
      linkText: '무재고 보기',
      href: `${ROUTES.inventory}?status=OUT_OF_STOCK`,
      flagTone: flagIf(value('outOfStockCount'), 'danger'),
    }),
    card('recentAdjustmentCount', {
      label: '최근 7일 조정',
      unit: '건',
      linkText: '조정 이력 보기',
      href: `${ROUTES.inventoryMovements}?type=ADJUST&from=${adjustFrom}&to=${today.format(DATE_FORMAT)}`,
      flagTone: null,
    }),
    card('poDraftCount', {
      label: '확정 대기 구매',
      unit: '건',
      linkText: '확정 대기 보기',
      href: `${ROUTES.purchaseOrders}?status=DRAFT`,
      flagTone: null,
    }),
    card('poConfirmedCount', {
      label: '도착 예정 구매',
      unit: '건',
      linkText: '도착 예정 보기',
      href: `${ROUTES.purchaseOrders}?status=CONFIRMED,RECEIVING`,
      flagTone: flagIf(poOverdue, 'danger'),
      extraText: poOverdue ? `지연 ${formatNumber(poOverdue)}건` : '',
    }),
    card('soRequestedCount', {
      label: '승인 대기 발주',
      unit: '건',
      linkText: '승인 대기 보기',
      href: `${ROUTES.salesOrders}?status=REQUESTED,APPROVING`,
      flagTone: flagIf(value('soRequestedCount'), 'warning'),
    }),
    card('soApprovedCount', {
      label: '도착 대기 발주',
      unit: '건',
      linkText: '도착 대기 보기',
      href: `${ROUTES.salesOrders}?status=APPROVED,RECEIVING`,
      flagTone: null,
    }),
  ]
}

const FIRST_PENDING_PAGES: Record<PendingOrderType, number> = { REQUESTED: 1, OVERDUE: 1 }

export function useHqDashboardViewModel() {
  // 1. 상태
  const [pendingType, setPendingType] = useState<PendingOrderType>('REQUESTED')
  // 탭마다 보던 페이지를 따로 기억
  const [pendingPages, setPendingPages] = useState(FIRST_PENDING_PAGES)
  // 페이지당 건수는 두 탭이 같이 쓴다
  const [pendingPageSize, setPendingPageSize] = useState(PENDING_ORDER_DEFAULT_PAGE_SIZE)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null)

  // 2. 데이터
  const overview = useDashboardOverview()
  // 탭을 바꿀 때 기다리거나 이전 탭 목록이 비치지 않게 두 탭을 함께 받는다
  const requestedOrders = usePendingOrders('REQUESTED', pendingPages.REQUESTED - 1, pendingPageSize)
  const overdueOrders = usePendingOrders('OVERDUE', pendingPages.OVERDUE - 1, pendingPageSize)
  const pending = pendingType === 'REQUESTED' ? requestedOrders : overdueOrders
  const activity = useRecentActivity()
  const canApprove = usePermission('so.approve')

  // 3. 계산값
  const today = dayjs()

  // 세 API가 모두 정상이고 KPI에 빈 값이 없을 때만 마지막 갱신 시각을 바꾼다.
  // 처리 대기의 페이지만 넘겨도 시각이 바뀌지 않게 처리 대기 시각은 넣지 않는다
  const isOverviewComplete =
    overview.isSuccess && OVERVIEW_FIELDS.every((field) => overview.data[field] !== null)
  const completedAt =
    isOverviewComplete && requestedOrders.isSuccess && overdueOrders.isSuccess && activity.isSuccess
      ? Math.max(overview.dataUpdatedAt, activity.dataUpdatedAt)
      : null
  if (completedAt !== null && completedAt !== lastUpdatedAt) setLastUpdatedAt(completedAt)

  const pendingCount: Record<PendingOrderType, number | null | undefined> = {
    REQUESTED: overview.data?.soRequestedCount,
    OVERDUE: overview.data?.soOverdueCount,
  }
  const pendingTabs: PendingTab[] = (['REQUESTED', 'OVERDUE'] as const).map((type) => ({
    type,
    label: PENDING_LABEL[type],
    countText: countText(pendingCount[type]),
    isSelected: type === pendingType,
  }))
  const pendingRows = (pending.data?.content ?? []).map((order) =>
    toPendingRow(order, pendingType, today, canApprove),
  )

  const activityBars: ActivityBar[] = (activity.data?.days ?? []).map((day) => ({
    date: day.date,
    dayLabel: dayjs(day.date).format('DD'),
    inbound: day.inboundCount,
    outbound: day.outboundCount,
  }))
  const activityTotal = activity.data
    ? activity.data.inboundTotal + activity.data.outboundTotal
    : null

  const isRefreshing =
    overview.isFetching ||
    requestedOrders.isFetching ||
    overdueOrders.isFetching ||
    activity.isFetching

  // 4. 동작
  // 건수가 바뀌면 보던 페이지 번호가 맞지 않으므로 두 탭 모두 1페이지로
  const changePendingPageSize = (size: number) => {
    setPendingPageSize(size)
    setPendingPages(FIRST_PENDING_PAGES)
  }
  const refresh = () => {
    void overview.refetch()
    void requestedOrders.refetch()
    void overdueOrders.refetch()
    void activity.refetch()
  }

  return {
    // 머리
    lastUpdatedText: lastUpdatedAt ? formatDateTime(new Date(lastUpdatedAt).toISOString()) : '',
    isRefreshing,
    refresh,

    // KPI
    kpiCards: toKpiCards(overview.data, today),
    isKpiLoading: overview.isPending,
    isKpiError: overview.isError && !overview.data,
    retryKpi: () => void overview.refetch(),

    // 처리 대기
    pendingType,
    pendingTabs,
    selectPendingType: setPendingType,
    pendingPage: pendingPages[pendingType],
    pendingTotalPages: pending.data?.totalPages ?? 0,
    changePendingPage: (page: number) =>
      setPendingPages((prev) => ({ ...prev, [pendingType]: page })),
    pendingPageSize,
    changePendingPageSize,
    pendingRows,
    // 발주 상세의 '←'가 대시보드로 돌아오게
    pendingLinkState: withBackTo(ROUTES.dashboard),
    pendingDateLabel: pendingType === 'REQUESTED' ? '요청일' : '도착 희망일',
    pendingBadgeLabel: pendingType === 'REQUESTED' ? '대기' : '지연',
    pendingEmptyText: PENDING_EMPTY_TEXT[pendingType],
    pendingAllHref:
      pendingType === 'REQUESTED'
        ? `${ROUTES.salesOrders}?status=REQUESTED,APPROVING`
        : `${ROUTES.salesOrders}?status=APPROVED&overdue=true`,
    isPendingLoading: pending.isPending,
    isPendingError: pending.isError && !pending.data,
    retryPending: () => void pending.refetch(),

    // 최근 7일 활동
    activityBars,
    activityTotalText: countText(activityTotal),
    inboundTotalText: countText(activity.data?.inboundTotal),
    outboundTotalText: countText(activity.data?.outboundTotal),
    isActivityLoading: activity.isPending,
    isActivityError: activity.isError && !activity.data,
    retryActivity: () => void activity.refetch(),
  }
}
