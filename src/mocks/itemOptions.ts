import { findMockCategory, mockItems } from '@/mocks/data/items'
import { mockStocks } from '@/mocks/data/stocks'

// 부품 선택 목록 (활성 부품 + 지정 창고 현재고). 재고 행이 없으면 현재고 0
// PO-08(/purchase-orders/item-options)과 IV 공용 API(/stocks/item-options)가 같은 결과를 쓴다
export function toItemOptionPage(params: URLSearchParams, warehouseId: number) {
  const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
  const rootCategoryId = Number(params.get('rootCategoryId') ?? 0)
  const categoryId = Number(params.get('categoryId') ?? 0)
  const shortageOnly = params.get('shortageOnly') === 'true'
  const direction = (params.get('sort') ?? 'stockRatio,asc').split(',')[1] === 'desc' ? -1 : 1
  const page = Number(params.get('page') ?? 0)
  const size = Number(params.get('size') ?? 20)

  // 검색 · 분류 조건에 맞는 활성 부품 + 선택 창고 현재고
  const matched = mockItems
    .filter((item) => item.active)
    .filter((item) => {
      const category = findMockCategory(item.categoryId)
      const rootId = category?.parentCategoryId ?? item.categoryId
      return (
        (!keyword ||
          item.name.toLowerCase().includes(keyword) ||
          item.sku.toLowerCase().includes(keyword)) &&
        (!rootCategoryId || rootId === rootCategoryId) &&
        (!categoryId || item.categoryId === categoryId)
      )
    })
    .map((item) => {
      const category = findMockCategory(item.categoryId)
      const parent =
        category?.parentCategoryId == null ? undefined : findMockCategory(category.parentCategoryId)
      const currentQuantity =
        mockStocks.find((stock) => stock.itemId === item.id && stock.warehouseId === warehouseId)
          ?.quantity ?? 0
      return {
        itemId: item.id,
        sku: item.sku,
        name: item.name,
        categoryId: item.categoryId,
        categoryPath: [parent?.name, category?.name].filter((name): name is string =>
          Boolean(name),
        ),
        unit: item.unit,
        currentQuantity,
        safetyQuantity: item.safetyQuantity,
        shortage: currentQuantity < item.safetyQuantity,
        unitPrice: item.unitPrice,
      }
    })

  // 현재고/안전재고 비율 정렬. 안전재고 0은 항상 마지막, 동률은 itemId ASC
  const sorted = matched
    .filter((option) => !shortageOnly || option.shortage)
    .sort((a, b) => {
      if (a.safetyQuantity === 0 || b.safetyQuantity === 0) {
        return (
          (a.safetyQuantity === 0 ? 1 : 0) - (b.safetyQuantity === 0 ? 1 : 0) || a.itemId - b.itemId
        )
      }
      const ratio = a.currentQuantity / a.safetyQuantity - b.currentQuantity / b.safetyQuantity
      return direction * ratio || a.itemId - b.itemId
    })

  const totalPages = Math.ceil(sorted.length / size)
  return {
    content: sorted.slice(page * size, page * size + size),
    matchedCount: matched.length,
    shortageCount: matched.filter((option) => option.shortage).length,
    page,
    size,
    totalElements: sorted.length,
    totalPages,
    hasNext: page + 1 < totalPages,
  }
}
