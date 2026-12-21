import type { AxiosResponse } from 'axios'
import type {
  Category,
  CategoryDto,
  ChangeItemStatusRequest,
  CreateItemRequest,
  Item,
  ItemDto,
  ItemListRequest,
  ItemPage,
  PartOption,
  PartOptionPage,
  PartOptionPageDto,
  PartOptionsRequest,
  UpdateItemRequest,
} from '@/features/items/model/item.types'
import { client } from '@/shared/api/client'
import type { ApiResponse, PageResponse } from '@/shared/api/types'
import { PART_OPTION_PAGE_SIZE, PART_OPTION_SORT } from '@/features/items/model/item.constants'

function unwrap<T>(response: AxiosResponse<ApiResponse<T>>): T {
  return response.data.data
}

function toItem(dto: ItemDto): Item {
  return {
    id: dto.id,
    sku: dto.sku,
    name: dto.name,
    categoryId: dto.categoryId,
    rootCategoryId: dto.rootCategoryId,
    categoryPath: dto.categoryPath,
    barcode: dto.barcode ?? '',
    description: dto.description ?? '',
    unit: dto.unit,
    safetyQuantity: dto.safetyQuantity,
    unitPrice: dto.unitPrice,
    isActive: dto.active,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
}

function toCategory(dto: CategoryDto): Category {
  return { id: dto.id, code: dto.code, name: dto.name, hasChildren: dto.hasChildren }
}

async function getList(request: ItemListRequest, signal?: AbortSignal): Promise<ItemPage> {
  const response = await client.get<ApiResponse<PageResponse<ItemDto>>>('/items', {
    params: request,
    signal,
  })
  const data = unwrap(response)
  return {
    items: data.content.map(toItem),
    page: data.page,
    totalElements: data.totalElements,
    totalPages: data.totalPages,
    hasNext: data.hasNext,
  }
}

// parentCategoryId를 생략하면 대분류, 지정하면 그 대분류의 직계 하위 분류
async function getCategories(parentCategoryId?: number): Promise<Category[]> {
  const response = await client.get<ApiResponse<CategoryDto[]>>('/categories', {
    params: { parentCategoryId },
  })
  return unwrap(response).map(toCategory)
}

async function changeStatus(itemId: number, request: ChangeItemStatusRequest): Promise<Item> {
  const response = await client.patch<ApiResponse<ItemDto>>(`/items/${itemId}/status`, request)
  return toItem(unwrap(response))
}

async function getOne(itemId: number, signal?: AbortSignal): Promise<Item> {
  const response = await client.get<ApiResponse<ItemDto>>(`/items/${itemId}`, { signal })
  return toItem(unwrap(response))
}

async function create(request: CreateItemRequest): Promise<Item> {
  const response = await client.post<ApiResponse<ItemDto>>('/items', request)
  return toItem(unwrap(response))
}

async function update(itemId: number, request: UpdateItemRequest): Promise<Item> {
  const response = await client.put<ApiResponse<ItemDto>>(`/items/${itemId}`, request)
  return toItem(unwrap(response))
}

// 부품 검색 모달 목록 (활성 부품 + 창고 현재고). 재고 데이터라 Inventory API를 부른다
async function getPartOptions(
  request: PartOptionsRequest,
  signal?: AbortSignal,
): Promise<PartOptionPage> {
  const response = await client.get<ApiResponse<PartOptionPageDto>>('/stocks/item-options', {
    params: request,
    signal,
  })
  const data = unwrap(response)
  return {
    options: data.content.map((dto) => ({
      itemId: dto.itemId,
      sku: dto.sku,
      name: dto.name,
      categoryText: dto.categoryPath.join(' › '),
      unit: dto.unit,
      isStocked: dto.stocked,
      currentQuantity: dto.currentQuantity,
      safetyQuantity: dto.safetyQuantity,
      isShortage: dto.shortage,
      unitPrice: dto.unitPrice,
    })),
    matchedCount: data.matchedCount,
    shortageCount: data.shortageCount,
    page: data.page,
    totalElements: data.totalElements,
    hasNext: data.hasNext,
  }
}

// 부품 코드(SKU)가 정확히 같은 부품 1건 (SO-07 스캔). 없으면 null
// 전용 API가 없어 부품 검색(부분 일치)을 부르고 여기서 정확히 같은 것만 고른다
async function findPartBySku(
  warehouseId: number,
  sku: string,
  signal?: AbortSignal,
): Promise<PartOption | null> {
  const page = await getPartOptions(
    {
      warehouseId,
      keyword: sku,
      sort: PART_OPTION_SORT.SHORTAGE_FIRST,
      page: 0,
      size: PART_OPTION_PAGE_SIZE,
    },
    signal,
  )
  return page.options.find((option) => option.sku.toUpperCase() === sku) ?? null
}

export const itemRepository = {
  getList,
  getOne,
  getCategories,
  create,
  update,
  changeStatus,
  getPartOptions,
  findPartBySku,
}
