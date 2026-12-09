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
  UpdateItemRequest,
} from '@/features/items/model/item.types'
import { client } from '@/shared/api/client'
import type { ApiResponse, PageResponse } from '@/shared/api/types'

// TODO(윤서): 성공 응답 래퍼({ status, data })를 client에서 공통으로 벗기기로 정하면 이 함수를 지운다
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
    defaultSafetyQuantity: dto.defaultSafetyQuantity,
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

export const itemRepository = {
  getList,
  getOne,
  getCategories,
  create,
  update,
  changeStatus,
}
