import dayjs from 'dayjs'
import {
  STOCK_MOVEMENT_TYPE,
  STOCK_MOVEMENT_TYPE_LABEL,
} from '@/features/stocks/model/stock.constants'
import {
  FIELD_OUTBOUND_REASON_TONE,
  STOCK_INPUT_METHOD_LABEL,
  STOCK_MOVEMENT_REASON_LABEL,
  STOCK_REFERENCE_TYPE,
  UNKNOWN_ACTOR_LABEL,
} from '@/features/stocks/model/stockMovement.constants'
import type { StockMovementDetail } from '@/features/stocks/model/stockMovement.types'
import { useStockMovementDetail } from '@/features/stocks/model/stockMovementQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { isBranchRole } from '@/shared/auth/permissions'
import { ROUTES } from '@/shared/constants/routes'
import { formatNumber } from '@/shared/lib/format/number'

// 모달 세 가지: 현장 출고 / 재고 조정 / 입고,출고
export type StockMovementDetailVariant = 'fieldOutbound' | 'adjust' | 'general'

const EMPTY = '—'

function variantOf(detail: StockMovementDetail | undefined): StockMovementDetailVariant {
  if (detail?.movementType === STOCK_MOVEMENT_TYPE.FIELD_OUTBOUND) return 'fieldOutbound'
  if (detail?.movementType === STOCK_MOVEMENT_TYPE.ADJUST) return 'adjust'
  return 'general'
}

// "BR002 정민수". 사용자를 못 찾으면 미확인 작업자
function actorText(detail: StockMovementDetail): string {
  if (!detail.actorName) return UNKNOWN_ACTOR_LABEL
  return [detail.actorEmployeeNumber, detail.actorName].filter(Boolean).join(' ')
}

function wonText(value: number | null): string {
  return value === null ? EMPTY : `₩${formatNumber(value)}`
}

// 원천 주문 화면 (같은 탭, 주문 PK). 지점 역할은 지점 발주 상세로
function referenceHref(detail: StockMovementDetail, isBranch: boolean): string | null {
  if (detail.referenceId === null) return null
  const id = String(detail.referenceId)
  if (detail.referenceType === STOCK_REFERENCE_TYPE.PURCHASE_ORDER) return ROUTES.poDetail(id)
  if (detail.referenceType === STOCK_REFERENCE_TYPE.SALES_ORDER) {
    return isBranch ? ROUTES.branchOrderDetail(id) : ROUTES.soDetail(id)
  }
  return null
}

export function useStockMovementDetailViewModel(movementId: number) {
  // 1. 훅
  const detailQuery = useStockMovementDetail(movementId)
  const role = useAuthStore((state) => state.user?.role)
  const isBranch = role !== undefined && isBranchRole(role)

  // 2. 계산값
  const detail = detailQuery.data
  const variant = variantOf(detail)
  const isDecrease = (detail?.deltaQuantity ?? 0) < 0
  const reasonLabel = detail
    ? (STOCK_MOVEMENT_REASON_LABEL[detail.reason] ?? (detail.reason || EMPTY))
    : ''

  const titles: Record<StockMovementDetailVariant, { title: string; subtitle: string }> = {
    fieldOutbound: { title: '현장 출고 상세', subtitle: '지점 현장 출고로 등록한 내용' },
    adjust: { title: '재고 조정 상세', subtitle: '재고 조정으로 등록한 내용' },
    general: {
      title: '재고 이동 상세',
      subtitle: detail ? `${STOCK_MOVEMENT_TYPE_LABEL[detail.movementType]} 이력` : '',
    },
  }

  return {
    variant,
    ...titles[variant],
    isLoading: detailQuery.isPending,
    isError: detailQuery.isError,
    errorMessage: isApiError(detailQuery.error)
      ? detailQuery.error.message
      : '재고 이동 상세를 불러오지 못했습니다.',
    retry: () => void detailQuery.refetch(),

    // 부품과 증감 수량
    itemName: detail?.itemName ?? '',
    itemSku: detail?.itemSku ?? '',
    quantityText: detail
      ? `${isDecrease ? '−' : '+'}${formatNumber(Math.abs(detail.deltaQuantity))}`
      : '',
    isDecrease,
    unit: detail?.unit ?? '',

    // 공통
    createdAtText: detail ? dayjs(detail.createdAt).format('YYYY-MM-DD HH:mm:ss') : '',
    warehouseName: detail?.warehouseName ?? '',
    typeLabel: detail ? STOCK_MOVEMENT_TYPE_LABEL[detail.movementType] : '',
    reasonLabel,
    // 현장 출고 사용 사유 배지 색 (수리 남색, 교환 초록, 검사 회색, 기타 주황)
    fieldReasonTone: detail ? (FIELD_OUTBOUND_REASON_TONE[detail.reason] ?? 'neutral') : 'neutral',
    memoText: detail?.memo || EMPTY,
    actorText: detail ? actorText(detail) : '',

    // 작업번호 (일반: PO,SO 주문번호 링크 / 현장 출고: WO 작업번호)
    referenceText: detail?.referenceNumber ?? EMPTY,
    referenceHref: detail ? referenceHref(detail, isBranch) : null,

    // 현장 출고 전용
    inputMethodText: detail?.inputMethod
      ? (STOCK_INPUT_METHOD_LABEL[detail.inputMethod] ?? detail.inputMethod)
      : EMPTY,
    // 지점 직원은 응답에 금액 키가 없어 줄을 숨긴다
    hasAmount: detail?.hasAmount ?? false,
    unitPriceText: wonText(detail?.unitPrice ?? null),
    totalAmountText: wonText(detail?.totalAmount ?? null),
  }
}
