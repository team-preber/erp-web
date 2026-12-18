import type { ItemUnit } from '@/features/items/model/item.constants'

// 서버 응답, 요청

export type ItemDto = {
  id: number
  sku: string
  name: string
  categoryId: number
  categoryCode: string
  categoryName: string
  rootCategoryId: number
  rootCategoryCode: string
  rootCategoryName: string
  categoryPath: string[]
  barcode: string | null
  description: string | null
  unit: ItemUnit
  safetyQuantity: number
  unitPrice: number
  active: boolean
  createdAt: string
  updatedAt: string
}

export type CategoryDto = {
  id: number
  code: string
  name: string
  parentCategoryId: number | null
  parentCode: string | null
  hasChildren: boolean
  createdAt: string
  updatedAt: string
}

export type ItemListRequest = {
  keyword?: string
  categoryId?: number
  active?: boolean
  sort: string
  page: number
  size: number
}

export type ChangeItemStatusRequest = {
  active: boolean
}

// PUT은 전체 교체라 화면에 없는 barcode도 기존 값을 그대로 보내야 지워지지 않는다
export type UpdateItemRequest = {
  name: string
  categoryId: number
  barcode: string | null
  description: string | null
  unit: ItemUnit
  safetyQuantity: number
  unitPrice: number
}

// 부품코드(SKU)는 사용자가 입력하고 등록 후에는 바꿀 수 없어서 등록 요청에만 있다
export type CreateItemRequest = UpdateItemRequest & {
  sku: string
}

// 화면용 모델 (서버 null은 Repository에서 빈 문자열로 정리)

export type Item = {
  id: number
  sku: string
  name: string
  categoryId: number
  rootCategoryId: number
  categoryPath: string[]
  barcode: string
  description: string
  unit: ItemUnit
  safetyQuantity: number
  unitPrice: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type Category = {
  id: number
  code: string
  name: string
  hasChildren: boolean
}

export type ItemPage = {
  items: Item[]
  page: number
  totalElements: number
  totalPages: number
  hasNext: boolean
}

// ── 부품 검색 모달 (공용) ──
// TODO(지석): 명세 확정 후 경로 · 필드 확인 (PO-08을 Inventory로 옮긴 API, 가정: GET /stocks/item-options)

// warehouseId: 본사는 필수, 지점은 생략하면 서버가 토큰의 지점 창고로 처리
export type PartOptionsRequest = {
  warehouseId?: number
  keyword?: string
  rootCategoryId?: number
  categoryId?: number
  shortageOnly?: boolean
  sort: string
  page: number
  size: number
}

export type PartOptionDto = {
  itemId: number
  sku: string
  name: string
  categoryId: number
  categoryPath: string[]
  unit: string
  currentQuantity: number
  safetyQuantity: number
  shortage: boolean
  unitPrice: number
}

// matchedCount · shortageCount는 부족 필터와 무관하게 유지
export type PartOptionPageDto = {
  content: PartOptionDto[]
  matchedCount: number
  shortageCount: number
  page: number
  size: number
  totalElements: number
  totalPages: number
  hasNext: boolean
}

export type PartOption = {
  itemId: number
  sku: string
  name: string
  categoryText: string
  unit: string
  currentQuantity: number
  safetyQuantity: number
  isShortage: boolean
  unitPrice: number
}

export type PartOptionPage = {
  options: PartOption[]
  matchedCount: number
  shortageCount: number
  page: number
  totalElements: number
  hasNext: boolean
}
