import { useEffect } from 'react'
import {
  WAREHOUSE_ERROR_CODE,
  WAREHOUSE_TYPE,
  WAREHOUSE_TYPE_LABEL,
} from '@/features/warehouses/model/warehouse.constants'
import type { Warehouse, WarehouseDetail } from '@/features/warehouses/model/warehouse.types'
import {
  useRefreshWarehouseLists,
  useWarehouse,
  useWarehouseBranches,
} from '@/features/warehouses/model/warehouseQueries'
import { isApiError } from '@/shared/api/apiError'
import { usePermission } from '@/shared/auth/usePermission'
import { toast } from '@/shared/ui'
import { EMPTY_TEXT } from '@/shared/lib/format/empty'

export type WarehouseInfoField = {
  label: string
  value: string
  isWide: boolean
}

export type WarehouseBranchRow = {
  id: number
  code: string
  name: string
  addressText: string
  isActive: boolean
  statusLabel: string
}

function toInfoFields(warehouse: WarehouseDetail): WarehouseInfoField[] {
  const address = warehouse.address || '-'
  if (warehouse.type === WAREHOUSE_TYPE.HQ) {
    return [
      { label: '창고코드', value: warehouse.code, isWide: false },
      { label: '유형', value: '권역 창고', isWide: false },
      { label: '주소', value: address, isWide: true },
    ]
  }
  // 지점은 소속 권역을 이름 (코드)로 보여 준다
  const supply = warehouse.supplyWarehouseCode
    ? `${warehouse.supplyWarehouseName} (${warehouse.supplyWarehouseCode})`
    : warehouse.supplyWarehouseName || '-'
  return [
    { label: '창고코드', value: warehouse.code, isWide: false },
    { label: '유형', value: '지점', isWide: false },
    { label: '권역 창고', value: supply, isWide: false },
    { label: '주소', value: address, isWide: false },
  ]
}

function toBranchRow(branch: Warehouse): WarehouseBranchRow {
  return {
    id: branch.id,
    code: branch.code,
    name: branch.name,
    addressText: branch.address || EMPTY_TEXT,
    isActive: branch.isActive,
    statusLabel: branch.isActive ? '활성' : '비활성',
  }
}

// 창고 상세 모달. 권역이면 담당 지점 표까지 보여 준다
export function useWarehouseDetailViewModel(warehouseId: number, onClose: () => void) {
  // 1. 훅
  const detail = useWarehouse(warehouseId)
  const warehouse = detail.data
  const isHq = warehouse?.type === WAREHOUSE_TYPE.HQ
  const branches = useWarehouseBranches(isHq ? warehouseId : null)
  const refreshWarehouseLists = useRefreshWarehouseLists()
  const canWrite = usePermission('warehouse.write')

  // 2. 계산값
  const isNotFound =
    isApiError(detail.error) &&
    (detail.error.status === 404 || detail.error.code === WAREHOUSE_ERROR_CODE.NOT_FOUND)
  const branchPages = branches.data?.pages ?? []

  // 그사이 지워졌거나 볼 수 없는 창고면 모달을 닫고 목록을 새로 받는다
  useEffect(() => {
    if (!isNotFound) return
    toast.error('창고를 찾을 수 없습니다. 목록을 새로 불러옵니다')
    refreshWarehouseLists()
    onClose()
  }, [isNotFound, refreshWarehouseLists, onClose])

  // 3. 동작
  return {
    // 머리글
    title: warehouse?.name ?? '창고 상세',
    isLoaded: warehouse !== undefined,
    isHq,
    typeLabel: warehouse ? WAREHOUSE_TYPE_LABEL[warehouse.type] : '',
    isActive: warehouse?.isActive ?? false,
    statusLabel: warehouse?.isActive ? '활성' : '비활성',

    // 기본 정보
    isLoading: detail.isPending,
    isError: detail.isError && !isNotFound,
    errorMessage: isApiError(detail.error)
      ? detail.error.message
      : '창고 정보를 불러오지 못했습니다.',
    retry: () => void detail.refetch(),
    infoFields: warehouse ? toInfoFields(warehouse) : [],

    // 담당 지점(권역창고). 개수는 상세 응답의 branchCount (활성/비활성 모두)
    branchCount: warehouse?.branchCount ?? branchPages[0]?.totalElements ?? 0,
    branchRows: branchPages.flatMap((page) => page.warehouses).map(toBranchRow),
    isBranchLoading: branches.isPending,
    // 처음 묶음을 못 받았을 때만 표 대신 오류. 다음 묶음 실패는 표 아래에서 다시 시도
    isBranchError: branches.isError && !branches.isFetchNextPageError,
    retryBranches: () => void branches.refetch(),
    hasNextBranches: branches.hasNextPage,
    isFetchingNextBranches: branches.isFetchingNextPage,
    isNextBranchesError: branches.isFetchNextPageError,
    loadNextBranches: () => {
      if (branches.hasNextPage && !branches.isFetchingNextPage) void branches.fetchNextPage()
    },

    // 수정 버튼은 쓰기 권한이 있고 정보를 받은 뒤에만
    canEdit: canWrite && warehouse !== undefined,
    close: onClose,
  }
}
