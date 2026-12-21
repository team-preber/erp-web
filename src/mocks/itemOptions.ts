import { findMockCategory, mockItems } from '@/mocks/data/items'
import { mockStocks } from '@/mocks/data/stocks'

// 부품 선택 목록 (활성 부품 + 지정 창고 현재고). 재고 행이 없으면 미취급(현재고 0, 부족 아님)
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
      const stock = mockStocks.find(
        (candidate) => candidate.itemId === item.id && candidate.warehouseId === warehouseId,
      )
      const currentQuantity = stock?.quantity ?? 0
      return {
        itemId: item.id,
        sku: item.sku,
        name: item.name,
        categoryId: item.categoryId,
        categoryPath: [parent?.name, category?.name].filter((name): name is string =>
          Boolean(name),
        ),
        unit: item.unit,
        stocked: stock !== undefined,
        currentQuantity,
        safetyQuantity: item.safetyQuantity,
        shortage: stock !== undefined && currentQuantity < item.safetyQuantity,
        unitPrice: item.unitPrice,
      }
    })

  // 미취급은 정렬 방향과 관계없이 뒤로, 그 안에서 안전재고 0은 마지막, 현재고/안전재고 비율, 동률은 itemId ASC
  const sorted = matched
    .filter((option) => !shortageOnly || option.shortage)
    .sort(
      (a, b) =>
        Number(!a.stocked) - Number(!b.stocked) ||
        Number(a.safetyQuantity === 0) - Number(b.safetyQuantity === 0) ||
        direction * (a.currentQuantity * b.safetyQuantity - b.currentQuantity * a.safetyQuantity) ||
        a.itemId - b.itemId,
    )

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
