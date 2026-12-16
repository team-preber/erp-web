import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useRootCategories } from '@/features/items/model/itemQueries'
import {
  PAYMENT_TERMS_LABEL,
  VENDOR_CATEGORY_ALL,
  VENDOR_CATEGORY_CHIP_MAX,
  VENDOR_DEFAULT_PAGE_SIZE,
  VENDOR_DEFAULT_SORT,
  VENDOR_LIST_DEFAULT_PARAMS,
  VENDOR_PAGE_SIZE_OPTIONS,
  VENDOR_SORT_FIELD,
  VENDOR_STATUS_FILTER,
  VENDOR_STATUS_FILTER_OPTIONS,
  type SortDirection,
  type VendorSortField,
  type VendorStatusFilter,
} from '@/features/vendors/model/vendor.constants'
import type { Vendor, VendorListRequest } from '@/features/vendors/model/vendor.types'
import {
  useChangeVendorStatus,
  useRefreshVendorLists,
  useVendorList,
} from '@/features/vendors/model/vendorQueries'
import type { VendorFormTarget } from '@/features/vendors/viewmodel/useVendorFormViewModel'
import { isApiError } from '@/shared/api/apiError'
import { ROUTES } from '@/shared/constants/routes'
import { useListParams } from '@/shared/hooks/useListParams'
import { formatDate } from '@/shared/lib/format/date'
import { toast } from '@/shared/ui'

const EMPTY_TEXT = '—'

export type VendorListRow = {
  id: number
  code: string
  name: string
  detailHref: string
  // 담당 부품 영역: 앞 2개만 칩, 나머지는 +N (마우스를 올리면 전체)
  categoryChips: string[]
  categoryMoreText: string
  categoryAllText: string
  contactNameText: string
  phoneText: string
  paymentTermsText: string
  // 마지막 PO 확정일
  lastConfirmedText: string
  isActive: boolean
  statusLabel: string
}

function isStatusFilter(value: string): value is VendorStatusFilter {
  return Object.values(VENDOR_STATUS_FILTER).some((status) => status === value)
}

function isSortField(value: string): value is VendorSortField {
  return Object.values(VENDOR_SORT_FIELD).some((field) => field === value)
}

function parseSort(sort: string): { field: VendorSortField; direction: SortDirection } {
  const [field = '', direction = ''] = sort.split(',')
  if (!isSortField(field) || (direction !== 'asc' && direction !== 'desc')) {
    return { field: VENDOR_SORT_FIELD.CODE, direction: 'asc' }
  }
  return { field, direction }
}

function parsePageSize(size: number): number {
  return VENDOR_PAGE_SIZE_OPTIONS.some((option) => Number(option.value) === size)
    ? size
    : VENDOR_DEFAULT_PAGE_SIZE
}

// 'all'이나 숫자가 아닌 값은 전체로 본다
function parseCategory(category: string): string {
  return /^[1-9]\d*$/.test(category) ? category : VENDOR_CATEGORY_ALL
}

// 활성 true, 비활성 false, 전체는 파라미터 생략
function toActiveRequest(status: VendorStatusFilter): boolean | undefined {
  if (status === VENDOR_STATUS_FILTER.ACTIVE) return true
  if (status === VENDOR_STATUS_FILTER.INACTIVE) return false
  return undefined
}

function toRow(vendor: Vendor): VendorListRow {
  const names = vendor.categories.map((category) => category.name)
  const restCount = names.length - VENDOR_CATEGORY_CHIP_MAX
  return {
    id: vendor.id,
    code: vendor.code,
    name: vendor.name,
    detailHref: ROUTES.vendorDetail(String(vendor.id)),
    categoryChips: names.slice(0, VENDOR_CATEGORY_CHIP_MAX),
    categoryMoreText: restCount > 0 ? `+${restCount}` : '',
    categoryAllText: names.join(', '),
    contactNameText: vendor.contactName || EMPTY_TEXT,
    phoneText: vendor.phone,
    paymentTermsText: vendor.paymentTerms ? PAYMENT_TERMS_LABEL[vendor.paymentTerms] : EMPTY_TEXT,
    lastConfirmedText: vendor.lastConfirmedAt ? formatDate(vendor.lastConfirmedAt) : EMPTY_TEXT,
    isActive: vendor.isActive,
    statusLabel: vendor.isActive ? '활성' : '비활성',
  }
}

export function useVendorListViewModel() {
  // 1. 훅
  const navigate = useNavigate()
  const { params, setParams, resetParams } = useListParams(VENDOR_LIST_DEFAULT_PARAMS)
  const category = parseCategory(params.category)
  const status = isStatusFilter(params.status) ? params.status : VENDOR_STATUS_FILTER.ACTIVE
  const size = parsePageSize(params.size)
  // 검색어는 검색 버튼(Enter)을 누르기 전까지 입력 중인 값만 바뀐다
  const [keywordDraft, setKeywordDraft] = useState(params.q)
  // 추가 모달
  const [formTarget, setFormTarget] = useState<VendorFormTarget | null>(null)
  // 비활성화, 활성화 확인창
  const [statusTarget, setStatusTarget] = useState<Vendor | null>(null)
  const rootCategories = useRootCategories()
  const changeStatus = useChangeVendorStatus()
  const refreshVendorLists = useRefreshVendorLists()

  const request: VendorListRequest = {
    keyword: params.q.trim() || undefined,
    categoryId: category === VENDOR_CATEGORY_ALL ? undefined : Number(category),
    active: toActiveRequest(status),
    sort: params.sort,
    page: params.page - 1,
    size,
  }
  const vendorList = useVendorList(request)

  // 2. 계산값
  const totalElements = vendorList.data?.totalElements ?? 0
  const totalPages = vendorList.data?.totalPages ?? 0
  const vendors = vendorList.data?.vendors ?? []
  const rows = vendors.map(toRow)
  const sort = parseSort(params.sort)
  const isOutOfRange = !vendorList.isPending && totalPages > 0 && params.page > totalPages
  const isEmpty = !vendorList.isPending && !vendorList.isError && totalElements === 0
  const categoryOptions = [
    { value: VENDOR_CATEGORY_ALL, label: '부품 영역 전체' },
    ...(rootCategories.data ?? []).map((root) => ({ value: String(root.id), label: root.name })),
  ]

  // 범위 밖 페이지는 서버가 빈 목록을 주므로 마지막 페이지로 보정
  useEffect(() => {
    if (isOutOfRange) setParams({ page: totalPages })
  }, [isOutOfRange, totalPages, setParams])

  // 3. 동작
  const closeStatusChange = () => {
    if (changeStatus.isPending) return
    setStatusTarget(null)
  }

  const confirmStatusChange = () => {
    if (!statusTarget) return
    const isDeactivating = statusTarget.isActive
    changeStatus.mutate(
      { vendorId: statusTarget.id, isActive: !isDeactivating },
      {
        onSuccess: (updated) => {
          toast.success(
            isDeactivating
              ? `${updated.name} 공급사가 비활성화되었습니다`
              : `${updated.name} 공급사가 활성화되었습니다`,
          )
          setStatusTarget(null)
        },
        onError: (error) => {
          // 그사이 없어진 공급사면 목록을 다시 받는다
          if (isApiError(error) && error.status === 404) refreshVendorLists()
          toast.error(isApiError(error) ? error.message : '상태를 바꾸지 못했습니다')
          setStatusTarget(null)
        },
      },
    )
  }

  return {
    // 상단
    openCreate: () => setFormTarget({ mode: 'create' }),

    // 검색, 필터
    keywordDraft,
    changeKeywordDraft: setKeywordDraft,
    search: () => setParams({ q: keywordDraft.trim(), page: 1 }),
    category,
    categoryOptions,
    changeCategory: (nextCategory: string) => setParams({ category: nextCategory, page: 1 }),
    status,
    statusOptions: VENDOR_STATUS_FILTER_OPTIONS,
    changeStatus: (nextStatus: VendorStatusFilter) => setParams({ status: nextStatus, page: 1 }),
    // 처음 들어온 상태(부품 영역 전체, 활성, 코드순)로 되돌린다
    reset: () => {
      setKeywordDraft('')
      resetParams()
    },
    isSearching: vendorList.isFetching,

    // 정렬 (열 제목: 오름차순 → 내림차순 → 해제(코드 오름차순), 바꾸면 1페이지부터)
    sortField: sort.field,
    sortDirection: sort.direction,
    toggleSort: (field: VendorSortField) => {
      const isSame = sort.field === field
      const nextSort = !isSame
        ? `${field},asc`
        : sort.direction === 'asc'
          ? `${field},desc`
          : VENDOR_DEFAULT_SORT
      setParams({ sort: nextSort, page: 1 })
    },

    // 목록
    rows,
    totalElements,
    totalPages,
    currentPage: Math.min(params.page, Math.max(totalPages, 1)),
    isLoading: vendorList.isPending,
    isError: vendorList.isError,
    errorMessage: isApiError(vendorList.error)
      ? vendorList.error.message
      : '공급사 목록을 불러오지 못했습니다.',
    retry: () => void vendorList.refetch(),
    isEmpty,
    goToPage: (page: number) => setParams({ page }),
    pageSize: String(size),
    pageSizeOptions: VENDOR_PAGE_SIZE_OPTIONS,
    // 페이지 크기를 바꾸면 1페이지부터
    changePageSize: (nextSize: string) => setParams({ size: Number(nextSize), page: 1 }),

    // 상세 (공급사명 링크, ⋮ 상세 보기)
    openDetail: (vendorId: number) => void navigate(ROUTES.vendorDetail(String(vendorId))),

    // 추가 모달
    formTarget,
    closeForm: () => setFormTarget(null),

    // 비활성화, 활성화 (⋮ 메뉴 → 확인창)
    openStatusChange: (vendorId: number) =>
      setStatusTarget(vendors.find((vendor) => vendor.id === vendorId) ?? null),
    statusTarget,
    isChangingStatus: changeStatus.isPending,
    closeStatusChange,
    confirmStatusChange,
  }
}
