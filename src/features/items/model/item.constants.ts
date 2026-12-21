import { LIST_DEFAULT_PAGE_SIZE } from '@/shared/constants/pagination'

// 부품 단위 총 6개
export const ITEM_UNIT = {
  EA: 'EA',
  BOX: 'BOX',
  SET: 'SET',
  KG: 'KG',
  M: 'M',
  L: 'L',
} as const

export type ItemUnit = (typeof ITEM_UNIT)[keyof typeof ITEM_UNIT]

export const ITEM_UNIT_OPTIONS = Object.values(ITEM_UNIT).map((unit) => ({
  value: unit,
  label: unit,
}))

// 서버 오류 코드
export const ITEM_ERROR_CODE = {
  SKU_DUPLICATE: 'ITEM_SKU_DUPLICATE',
  UNIT_IN_USE: 'ITEM_UNIT_IN_USE',
  NOT_FOUND: 'ITEM_NOT_FOUND',
} as const

export const ITEM_SKU_MAX_LENGTH = 20
export const ITEM_NAME_MAX_LENGTH = 100
export const ITEM_DESCRIPTION_MAX_LENGTH = 500
export const ITEM_PRICE_MAX_DIGITS = 15 // 단가 입력은 15자리까지만

export const ITEM_STATUS_FILTER = {
  ALL: '',
  ACTIVE: 'active',
  INACTIVE: 'inactive',
} as const

export type ItemStatusFilter = (typeof ITEM_STATUS_FILTER)[keyof typeof ITEM_STATUS_FILTER]

export const ITEM_STATUS_FILTER_OPTIONS = [
  { value: ITEM_STATUS_FILTER.ALL, label: '상태 전체' },
  { value: ITEM_STATUS_FILTER.ACTIVE, label: '활성' },
  { value: ITEM_STATUS_FILTER.INACTIVE, label: '비활성' },
] as const

// 서버 sort 필드명을 그대로 URL에 쓴다 (sort=name,asc)
export const ITEM_SORT_FIELD = {
  NAME: 'name',
  SKU: 'sku',
  CATEGORY: 'categoryName',
  UNIT: 'unit',
  SAFETY_QUANTITY: 'safetyQuantity',
  ACTIVE: 'active',
  UPDATED_AT: 'updatedAt',
} as const

export type ItemSortField = (typeof ITEM_SORT_FIELD)[keyof typeof ITEM_SORT_FIELD]
export type SortDirection = 'asc' | 'desc'

export const ITEM_SORT_FIELD_LABEL: Record<ItemSortField, string> = {
  name: '부품명',
  sku: '부품코드',
  categoryName: '분류',
  unit: '단위',
  safetyQuantity: '안전재고',
  active: '상태',
  updatedAt: '최근 수정일',
}

// 정렬 드롭다운에 고정으로 보이는 항목. 나머지 컬럼은 헤더로 정렬했을 때만 드롭다운에 표시
export const ITEM_SORT_DROPDOWN_FIELDS: readonly ItemSortField[] = [
  ITEM_SORT_FIELD.NAME,
  ITEM_SORT_FIELD.SKU,
  ITEM_SORT_FIELD.UPDATED_AT,
]

export const ITEM_DEFAULT_SORT = 'name,asc'

// 목록 URL 파라미터 기본값. category, subCategory는 분류 ID 문자열
export const ITEM_LIST_DEFAULT_PARAMS = {
  q: '',
  category: '',
  subCategory: '',
  status: ITEM_STATUS_FILTER.ALL as string,
  sort: ITEM_DEFAULT_SORT,
  page: 1,
  size: LIST_DEFAULT_PAGE_SIZE,
}

export const ITEM_KEYWORD_MAX_LENGTH = 100

// 부품 검색 모달 (PO-02 · SO-05 공용): 20건씩, 기본은 부족한 순 (현재고/안전재고 비율 낮은 순)
export const PART_OPTION_PAGE_SIZE = 20
export const PART_OPTION_SORT = {
  SHORTAGE_FIRST: 'stockRatio,asc',
  PLENTY_FIRST: 'stockRatio,desc',
} as const

// 활성 상태를 바꾼 뒤 토스트 문구
export function itemStatusChangedText(item: { name: string; isActive: boolean }): string {
  return `${item.name} 부품이 ${item.isActive ? '활성화' : '비활성화'}되었습니다`
}
