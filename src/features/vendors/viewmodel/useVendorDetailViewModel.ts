import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import {
  PURCHASE_ORDER_STATUS,
  type PurchaseOrderStatus,
} from '@/features/purchaseOrders/model/purchaseOrder.constants'
import {
  PAYMENT_TERMS_LABEL,
  VENDOR_DETAIL_DEFAULT_PARAMS,
  VENDOR_HISTORY_STATUS_ALL,
  VENDOR_PURCHASE_ORDER_PAGE_SIZE,
} from '@/features/vendors/model/vendor.constants'
import type { VendorDetail, VendorPurchaseOrder } from '@/features/vendors/model/vendor.types'
import {
  useChangeVendorStatus,
  useVendorDetail,
  useVendorPurchaseOrders,
} from '@/features/vendors/model/vendorQueries'
import type { VendorFormTarget } from '@/features/vendors/viewmodel/useVendorFormViewModel'
import { isApiError } from '@/shared/api/apiError'
import { ROUTES } from '@/shared/constants/routes'
import { useListParams } from '@/shared/hooks/useListParams'
import { formatDate } from '@/shared/lib/format/date'
import { formatNumber, formatWon } from '@/shared/lib/format/number'
import { toast } from '@/shared/ui'

const EMPTY_TEXT = '—'

// 칩 순서: 전체 → 상태 흐름 순
const HISTORY_STATUSES: readonly PurchaseOrderStatus[] = [
  PURCHASE_ORDER_STATUS.DRAFT,
  PURCHASE_ORDER_STATUS.CONFIRMED,
  PURCHASE_ORDER_STATUS.RECEIVED,
  PURCHASE_ORDER_STATUS.CANCELED,
]

export type VendorInfoField = {
  label: string
  value: string
  // 주소, 메모는 두 칸을 쓴다
  isWide?: boolean
}

export type VendorKpi = {
  label: string
  value: string
  sub: string
}

export type VendorHistoryChip = {
  key: string
  label: string
  isSelected: boolean
}

export type VendorHistoryRow = {
  id: number
  href: string
  orderNumber: string
  status: PurchaseOrderStatus
  // 발주일 = 확정일
  confirmedText: string
  expectedArrivalText: string
  receiptText: string
  warehouseText: string
  lineCountText: string
  amountText: string
  createdByText: string
}

function isHistoryStatus(value: string): value is PurchaseOrderStatus {
  return HISTORY_STATUSES.some((status) => status === value)
}

function toInfoFields(vendor: VendorDetail): VendorInfoField[] {
  return [
    { label: '공급사코드', value: vendor.code },
    { label: '공급사명', value: vendor.name },
    { label: '상태', value: vendor.isActive ? '활성' : '비활성' },
    {
      label: '담당 부품 영역',
      value: vendor.categories.map((category) => category.name).join(', ') || EMPTY_TEXT,
    },
    { label: '담당자', value: vendor.contactName || EMPTY_TEXT },
    { label: '연락처', value: vendor.phone || EMPTY_TEXT },
    { label: '발주 수신 이메일', value: vendor.orderEmail || EMPTY_TEXT },
    {
      label: '결제 조건',
      value: vendor.paymentTerms ? PAYMENT_TERMS_LABEL[vendor.paymentTerms] : EMPTY_TEXT,
    },
    { label: '주소', value: vendor.address || EMPTY_TEXT, isWide: true },
    { label: '메모', value: vendor.memo || EMPTY_TEXT, isWide: true },
  ]
}

function toKpis(vendor: VendorDetail): VendorKpi[] {
  return [
    {
      label: '전체 거래',
      value: `${formatNumber(vendor.totalOrderCount)}건`,
      sub: 'DRAFT, CANCELED 포함',
    },
    {
      label: '누적 거래 금액',
      value: formatWon(vendor.totalTransactionAmount),
      sub: 'CONFIRMED, RECEIVED 합계 (VAT 별도)',
    },
    {
      label: '진행 중',
      value: `${formatNumber(vendor.inProgressOrderCount)}건`,
      sub: 'DRAFT, CONFIRMED',
    },
    {
      label: '최근 거래',
      value: vendor.lastConfirmedAt ? formatDate(vendor.lastConfirmedAt) : EMPTY_TEXT,
      sub: '마지막 발주 확정일',
    },
  ]
}

function toHistoryRow(order: VendorPurchaseOrder): VendorHistoryRow {
  return {
    id: order.id,
    href: ROUTES.poDetail(String(order.id)),
    orderNumber: order.orderNumber,
    status: order.status,
    confirmedText: order.confirmedAt ? formatDate(order.confirmedAt) : EMPTY_TEXT,
    expectedArrivalText: order.expectedArrivalDate ?? EMPTY_TEXT,
    receiptText: order.receiptDate ?? EMPTY_TEXT,
    warehouseText: order.warehouseName || EMPTY_TEXT,
    lineCountText: `${formatNumber(order.lineCount)}종`,
    amountText: formatWon(order.totalAmount),
    createdByText: order.createdByName || EMPTY_TEXT,
  }
}

// 공급사 상세: 정보, 거래 요약, 거래 이력, 수정, 비활성화
export function useVendorDetailViewModel() {
  // 1. 훅
  const navigate = useNavigate()
  const { vendorId: idParam = '' } = useParams()
  const vendorId = /^[1-9]\d*$/.test(idParam) ? Number(idParam) : 0
  // 거래 이력 상태 칩, 페이지는 URL에 둬서 PO 상세에 다녀와도 유지된다
  const { params, setParams } = useListParams(VENDOR_DETAIL_DEFAULT_PARAMS)
  const historyStatus = isHistoryStatus(params.status) ? params.status : undefined
  const [formTarget, setFormTarget] = useState<VendorFormTarget | null>(null)
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false)

  const detail = useVendorDetail(vendorId)
  const history = useVendorPurchaseOrders(vendorId, {
    status: historyStatus,
    page: params.page - 1,
    size: VENDOR_PURCHASE_ORDER_PAGE_SIZE,
  })
  const changeStatus = useChangeVendorStatus()

  // 2. 계산값
  const vendor = detail.data
  const isNotFound = vendorId === 0 || (isApiError(detail.error) && detail.error.status === 404)
  const totalPages = history.data?.totalPages ?? 0
  const isOutOfRange = !history.isPending && totalPages > 0 && params.page > totalPages
  const historyRows = (history.data?.purchaseOrders ?? []).map(toHistoryRow)
  const totalOrderCount = vendor?.totalOrderCount ?? 0

  // 칩 건수는 상세의 전체 기간 집계 (칩을 바꿔도 그대로)
  const historyChips: VendorHistoryChip[] = [
    {
      key: VENDOR_HISTORY_STATUS_ALL,
      label: `전체 ${formatNumber(totalOrderCount)}`,
      isSelected: historyStatus === undefined,
    },
    ...HISTORY_STATUSES.map((status) => ({
      key: status,
      label: `${status} ${formatNumber(vendor?.statusCounts[status] ?? 0)}`,
      isSelected: historyStatus === status,
    })),
  ]

  // 범위 밖 페이지는 서버가 빈 목록을 주므로 마지막 페이지로 보정
  useEffect(() => {
    if (isOutOfRange) setParams({ page: totalPages })
  }, [isOutOfRange, totalPages, setParams])

  // 3. 동작
  const confirmStatusChange = () => {
    if (!vendor || changeStatus.isPending) return
    const isDeactivating = vendor.isActive
    changeStatus.mutate(
      { vendorId: vendor.id, isActive: !isDeactivating },
      {
        onSuccess: (updated) => {
          toast.success(
            isDeactivating
              ? `${updated.name} 공급사가 비활성화되었습니다`
              : `${updated.name} 공급사가 활성화되었습니다`,
          )
          setIsStatusDialogOpen(false)
        },
        onError: (error) => {
          setIsStatusDialogOpen(false)
          toast.error(isApiError(error) ? error.message : '상태를 바꾸지 못했습니다')
          // 그사이 없어진 공급사면 목록으로
          if (isApiError(error) && error.status === 404) void navigate(ROUTES.vendors)
        },
      },
    )
  }

  return {
    // 상태
    isLoading: detail.isPending && vendorId !== 0,
    isNotFound,
    isError: detail.isError && !isNotFound,
    errorMessage: isApiError(detail.error)
      ? detail.error.message
      : '공급사 정보를 불러오지 못했습니다.',
    retry: () => void detail.refetch(),
    listHref: ROUTES.vendors,

    // 상단
    name: vendor?.name ?? '',
    code: vendor?.code ?? '',
    isActive: vendor?.isActive ?? true,
    statusLabel: vendor?.isActive === false ? '비활성' : '활성',
    statusActionLabel: vendor?.isActive === false ? '활성화' : '비활성화',

    // 공급사 정보, 거래 요약
    infoFields: vendor ? toInfoFields(vendor) : [],
    kpis: vendor ? toKpis(vendor) : [],

    // 거래 이력
    historyChips,
    changeHistoryStatus: (key: string) => setParams({ status: key, page: 1 }),
    historyRows,
    isHistoryLoading: history.isPending,
    isHistoryError: history.isError,
    historyErrorMessage: isApiError(history.error)
      ? history.error.message
      : '거래 이력을 불러오지 못했습니다.',
    retryHistory: () => void history.refetch(),
    isHistoryEmpty: !history.isPending && !history.isError && historyRows.length === 0,
    historyEmptyText:
      totalOrderCount === 0 ? '아직 거래 이력이 없습니다.' : '선택한 상태의 거래가 없습니다.',
    historyTotalPages: totalPages,
    historyPage: Math.min(params.page, Math.max(totalPages, 1)),
    goToHistoryPage: (page: number) => setParams({ page }),

    // 수정 모달
    formTarget,
    openEdit: () => {
      if (vendor) setFormTarget({ mode: 'edit', vendorId: vendor.id })
    },
    closeForm: () => setFormTarget(null),

    // 비활성화, 활성화 확인창
    isStatusDialogOpen,
    openStatusChange: () => setIsStatusDialogOpen(true),
    closeStatusChange: () => {
      if (!changeStatus.isPending) setIsStatusDialogOpen(false)
    },
    confirmStatusChange,
    isChangingStatus: changeStatus.isPending,
  }
}
