import { useEffect, useState } from 'react'
import {
  WAREHOUSE_DEFAULT_SORT,
  WAREHOUSE_LIST_DEFAULT_PARAMS,
  WAREHOUSE_SORT_FIELD,
  WAREHOUSE_STATUS_FILTER,
  WAREHOUSE_STATUS_FILTER_OPTIONS,
  WAREHOUSE_TYPE,
  WAREHOUSE_TYPE_FILTER,
  WAREHOUSE_TYPE_FILTER_OPTIONS,
  WAREHOUSE_TYPE_LABEL,
  type SortDirection,
  type WarehouseSortField,
  type WarehouseStatusFilter,
  type WarehouseType,
  type WarehouseTypeFilter,
} from '@/features/warehouses/model/warehouse.constants'
import type { Warehouse, WarehouseListRequest } from '@/features/warehouses/model/warehouse.types'
import {
  useChangeWarehouseStatus,
  useWarehouseList,
} from '@/features/warehouses/model/warehouseQueries'
import type { WarehouseFormTarget } from '@/features/warehouses/viewmodel/useWarehouseFormViewModel'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { isBranchRole } from '@/shared/auth/permissions'
import { usePermission } from '@/shared/auth/usePermission'
import { toListPageSize } from '@/shared/constants/pagination'
import { useListParams } from '@/shared/hooks/useListParams'
import { toast } from '@/shared/ui'
import { EMPTY_TEXT } from '@/shared/lib/format/empty'

export type WarehouseListRow = {
  id: number
  code: string
  name: string
  isHq: boolean
  typeLabel: string
  // 권역은 소속 권역에 - 표시
  supplyWarehouseText: string
  addressText: string
  isActive: boolean
  statusLabel: string
}

function isTypeFilter(value: string): value is WarehouseTypeFilter {
  return Object.values(WAREHOUSE_TYPE_FILTER).some((type) => type === value)
}

function isStatusFilter(value: string): value is WarehouseStatusFilter {
  return Object.values(WAREHOUSE_STATUS_FILTER).some((status) => status === value)
}

function isSortField(value: string): value is WarehouseSortField {
  return Object.values(WAREHOUSE_SORT_FIELD).some((field) => field === value)
}

function parseSort(sort: string): { field: WarehouseSortField; direction: SortDirection } {
  const [field = '', direction = ''] = sort.split(',')
  if (!isSortField(field) || (direction !== 'asc' && direction !== 'desc')) {
    return { field: WAREHOUSE_SORT_FIELD.CODE, direction: 'asc' }
  }
  return { field, direction }
}

function toTypeRequest(type: WarehouseTypeFilter): WarehouseType | undefined {
  if (type === WAREHOUSE_TYPE_FILTER.HQ) return WAREHOUSE_TYPE.HQ
  if (type === WAREHOUSE_TYPE_FILTER.BRANCH) return WAREHOUSE_TYPE.BRANCH
  return undefined
}

// 활성 true, 비활성 false, 전체는 파라미터 생략
function toActiveRequest(status: WarehouseStatusFilter): boolean | undefined {
  if (status === WAREHOUSE_STATUS_FILTER.ACTIVE) return true
  if (status === WAREHOUSE_STATUS_FILTER.INACTIVE) return false
  return undefined
}

function toRow(warehouse: Warehouse): WarehouseListRow {
  const isHq = warehouse.type === WAREHOUSE_TYPE.HQ
  return {
    id: warehouse.id,
    code: warehouse.code,
    name: warehouse.name,
    isHq,
    typeLabel: WAREHOUSE_TYPE_LABEL[warehouse.type],
    supplyWarehouseText: isHq ? EMPTY_TEXT : warehouse.supplyWarehouseName || EMPTY_TEXT,
    addressText: warehouse.address || EMPTY_TEXT,
    isActive: warehouse.isActive,
    statusLabel: warehouse.isActive ? '활성' : '비활성',
  }
}

export function useWarehouseListViewModel() {
  // 1. 훅
  const { params, setParams, resetParams } = useListParams(WAREHOUSE_LIST_DEFAULT_PARAMS)
  const type = isTypeFilter(params.type) ? params.type : WAREHOUSE_TYPE_FILTER.ALL
  const status = isStatusFilter(params.status) ? params.status : WAREHOUSE_STATUS_FILTER.ACTIVE
  const size = toListPageSize(params.size)
  // 검색어는 검색 버튼(Enter)을 누르기 전까지 입력 중인 값만 바뀐다
  const [keywordDraft, setKeywordDraft] = useState(params.q)
  // 상세 모달로 연 창고
  const [detailId, setDetailId] = useState<number | null>(null)
  // 추가,수정 모달
  const [formTarget, setFormTarget] = useState<WarehouseFormTarget | null>(null)
  // 비활성,비활성 해제 확인창. 실패 사유는 창을 닫지 않고 안에서 보여 준다
  const [statusTarget, setStatusTarget] = useState<Warehouse | null>(null)
  const [statusError, setStatusError] = useState('')
  const canWrite = usePermission('warehouse.write')
  const role = useAuthStore((state) => state.user?.role)
  // 지점은 조회만 해서 메뉴와 같이 창고 목록으로 부른다
  const title = role !== undefined && isBranchRole(role) ? '창고 목록' : '창고 관리'
  const changeStatus = useChangeWarehouseStatus()

  const request: WarehouseListRequest = {
    keyword: params.q.trim() || undefined,
    type: toTypeRequest(type),
    active: toActiveRequest(status),
    sort: params.sort,
    page: params.page - 1,
    size,
  }
  const warehouseList = useWarehouseList(request)

  // 2. 계산값
  const totalElements = warehouseList.data?.totalElements ?? 0
  const totalPages = warehouseList.data?.totalPages ?? 0
  const warehouses = warehouseList.data?.warehouses ?? []
  const rows = warehouses.map(toRow)
  const sort = parseSort(params.sort)
  const isOutOfRange = !warehouseList.isPending && totalPages > 0 && params.page > totalPages
  const isEmpty = !warehouseList.isPending && !warehouseList.isError && totalElements === 0

  // 범위 밖 페이지는 서버가 빈 목록을 주므로 마지막 페이지로 보정
  useEffect(() => {
    if (isOutOfRange) setParams({ page: totalPages })
  }, [isOutOfRange, totalPages, setParams])

  // 3. 동작
  const closeStatusChange = () => {
    if (changeStatus.isPending) return
    setStatusTarget(null)
    setStatusError('')
  }

  const confirmStatusChange = () => {
    if (!statusTarget) return
    const isDeactivating = statusTarget.isActive
    setStatusError('')
    changeStatus.mutate(
      { warehouseId: statusTarget.id, isActive: !isDeactivating },
      {
        onSuccess: (updated) => {
          toast.success(
            isDeactivating
              ? `${updated.name} 창고를 비활성 처리했습니다`
              : `${updated.name} 창고를 다시 활성화했습니다`,
          )
          setStatusTarget(null)
        },
        onError: (error) => {
          // 재고,진행 주문,참조 지점,마지막 권역,소속 권역 비활성 등 사유는 확인창 안에 보여 준다
          if (isApiError(error) && (error.status === 400 || error.status === 409)) {
            setStatusError(error.message)
            return
          }
          toast.error(isApiError(error) ? error.message : '상태를 바꾸지 못했습니다')
          setStatusTarget(null)
        },
      },
    )
  }

  return {
    // 상단 (쓰기는 관리자, 본사 매니저만)
    title,
    canWrite,
    isReadOnly: !canWrite,
    openCreate: () => setFormTarget({ mode: 'create' }),

    // 검색, 필터
    keywordDraft,
    changeKeywordDraft: setKeywordDraft,
    search: () => setParams({ q: keywordDraft.trim(), page: 1 }),
    type,
    typeOptions: WAREHOUSE_TYPE_FILTER_OPTIONS,
    changeType: (nextType: WarehouseTypeFilter) => setParams({ type: nextType, page: 1 }),
    status,
    statusOptions: WAREHOUSE_STATUS_FILTER_OPTIONS,
    changeStatus: (nextStatus: WarehouseStatusFilter) => setParams({ status: nextStatus, page: 1 }),
    // 처음 들어온 상태(유형 전체,활성,코드순)으로 되돌린다
    reset: () => {
      setKeywordDraft('')
      resetParams()
    },
    isSearching: warehouseList.isFetching,

    // 정렬 (열 제목: 오름차순 → 내림차순 → 해제(코드 오름차순), 바꾸면 1페이지부터)
    sortField: sort.field,
    sortDirection: sort.direction,
    toggleSort: (field: WarehouseSortField) => {
      const isSame = sort.field === field
      const nextSort = !isSame
        ? `${field},asc`
        : sort.direction === 'asc'
          ? `${field},desc`
          : WAREHOUSE_DEFAULT_SORT
      setParams({ sort: nextSort, page: 1 })
    },

    // 목록
    rows,
    totalElements,
    totalPages,
    currentPage: Math.min(params.page, Math.max(totalPages, 1)),
    isLoading: warehouseList.isPending,
    isError: warehouseList.isError,
    errorMessage: isApiError(warehouseList.error)
      ? warehouseList.error.message
      : '창고 목록을 불러오지 못했습니다.',
    retry: () => void warehouseList.refetch(),
    isEmpty,
    goToPage: (page: number) => setParams({ page }),
    pageSize: size,
    // 페이지 크기를 바꾸면 1페이지부터
    changePageSize: (nextSize: number) => setParams({ size: nextSize, page: 1 }),

    // 상세 모달
    detailId,
    openDetail: (warehouseId: number) => setDetailId(warehouseId),
    closeDetail: () => setDetailId(null),

    // 추가,수정 모달 (상세에서 수정을 누르면 상세를 닫고 수정 모달을 연다)
    formTarget,
    openEdit: (warehouseId: number) => {
      setDetailId(null)
      setFormTarget({ mode: 'edit', warehouseId })
    },
    closeForm: () => setFormTarget(null),

    // 비활성화,비활성 해제 (⋮ 메뉴 → 확인창)
    openStatusChange: (warehouseId: number) => {
      setStatusError('')
      setStatusTarget(warehouses.find((warehouse) => warehouse.id === warehouseId) ?? null)
    },
    statusTarget,
    isStatusTargetHq: statusTarget?.type === WAREHOUSE_TYPE.HQ,
    statusError,
    isChangingStatus: changeStatus.isPending,
    closeStatusChange,
    confirmStatusChange,
  }
}
