import { useState } from 'react'
import {
  STOCK_MOVEMENT_TYPE_LABEL,
  STOCK_STATUS,
  type StockMovementType,
} from '@/features/stocks/model/stock.constants'
import type { StockMovementSummary, WarehouseStock } from '@/features/stocks/model/stock.types'
import { useItemStockDetail } from '@/features/stocks/model/stockQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { isBranchRole } from '@/shared/auth/permissions'
import { ROUTES } from '@/shared/constants/routes'
import { formatDateTime } from '@/shared/lib/format/date'
import { formatNumber } from '@/shared/lib/format/number'

export type WarehouseStockRow = {
  id: number
  warehouseName: string
  quantityText: string
  safetyText: string
  // 안전재고 미만(부족,없음)이면 수량과 막대를 빨간색으로
  isShort: boolean
  // 막대 길이 (이 부품의 창고 중 가장 큰 값 = 100)
  barPercent: number
}

export type MovementRow = {
  id: number
  createdAtText: string
  movementType: StockMovementType
  typeLabel: string
  quantityText: string
  isDecrease: boolean
  warehouseName: string
}

function toWarehouseRow(warehouse: WarehouseStock, maxQuantity: number): WarehouseStockRow {
  return {
    id: warehouse.id,
    warehouseName: warehouse.warehouseName,
    quantityText: formatNumber(warehouse.currentQuantity),
    safetyText: formatNumber(warehouse.safetyQuantity),
    isShort:
      warehouse.status === STOCK_STATUS.LOW || warehouse.status === STOCK_STATUS.OUT_OF_STOCK,
    barPercent: Math.round((warehouse.currentQuantity / maxQuantity) * 100),
  }
}

function toMovementRow(movement: StockMovementSummary): MovementRow {
  const isDecrease = movement.deltaQuantity < 0
  return {
    id: movement.id,
    createdAtText: formatDateTime(movement.createdAt),
    movementType: movement.movementType,
    typeLabel: STOCK_MOVEMENT_TYPE_LABEL[movement.movementType],
    quantityText: `${isDecrease ? '−' : '+'}${formatNumber(Math.abs(movement.deltaQuantity))}`,
    isDecrease,
    warehouseName: movement.warehouseName,
  }
}

// 오른쪽 상세 패널. 부품이 바뀌면 화면에서 key로 새로 그려 지점 펼침 상태를 처음으로 돌린다
export function useStockDetailPanelViewModel(itemId: number | null) {
  // 1. 훅
  const detail = useItemStockDetail(itemId)
  const role = useAuthStore((state) => state.user?.role)
  const isBranch = role !== undefined && isBranchRole(role)
  const [isBranchOpen, setIsBranchOpen] = useState(false)

  // 2. 계산값
  const data = detail.data
  const warehouses = data?.warehouses ?? []
  // 막대 기준: 창고별 현재고,안전재고 중 가장 큰 값 (0으로 나누지 않게 최소 1)
  const maxQuantity = Math.max(
    1,
    ...warehouses.map((warehouse) => Math.max(warehouse.currentQuantity, warehouse.safetyQuantity)),
  )
  // 본사 역할만: 권역 창고 먼저 + 지점은 펼치기. 지점 역할은 자기 지점 한 줄뿐이라 위 합계와 같아 영역을 숨긴다
  const mainWarehouses = warehouses.filter((warehouse) => warehouse.isHq)
  const branchWarehouses = warehouses.filter((warehouse) => !warehouse.isHq)
  const hasBranchToggle = branchWarehouses.length > 0

  return {
    isEmpty: itemId === null,
    isLoading: detail.isPending && itemId !== null,
    isError: detail.isError,
    errorMessage: isApiError(detail.error)
      ? detail.error.message
      : '부품 재고 상세를 불러오지 못했습니다.',
    retry: () => void detail.refetch(),

    // 부품 정보
    itemName: data?.itemName ?? '',
    itemSku: data?.itemSku ?? '',
    categoryText: (data?.categoryPath ?? []).join(' / '),
    isItemInactive: data ? !data.isItemActive : false,
    totalText: formatNumber(data?.totalCurrentQuantity ?? 0),
    totalSafetyText: formatNumber(data?.totalSafetyQuantity ?? 0),
    isTotalShort: data ? data.totalCurrentQuantity < data.totalSafetyQuantity : false,

    // 창고별 재고 (본사 역할만)
    isWarehouseSectionVisible: !isBranch,
    warehouseRows: mainWarehouses.map((warehouse) => toWarehouseRow(warehouse, maxQuantity)),
    branchRows: isBranchOpen
      ? branchWarehouses.map((warehouse) => toWarehouseRow(warehouse, maxQuantity))
      : [],
    hasWarehouses: warehouses.length > 0,
    hasBranchToggle,
    branchCount: branchWarehouses.length,
    isBranchOpen,
    toggleBranch: () => setIsBranchOpen((isOpen) => !isOpen),

    // 최근 이동 5건
    movementRows: (data?.recentMovements ?? []).map(toMovementRow),

    // 재고 이력 화면으로 (부품 id로 거르고, 부품 코드는 칩 표시용)
    historyHref: data
      ? `${ROUTES.inventoryMovements}?${new URLSearchParams({ itemId: String(data.itemId), itemSku: data.itemSku }).toString()}`
      : ROUTES.inventoryMovements,
  }
}
