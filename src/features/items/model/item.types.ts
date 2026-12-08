import type { ItemUnit } from '@/features/items/model/item.constants'

// 서버 응답, 요청 (IM-01 · CT-01)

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
  defaultSafetyQuantity: number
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
  defaultSafetyQuantity: number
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
