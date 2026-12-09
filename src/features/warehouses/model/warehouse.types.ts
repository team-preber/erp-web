import type { WarehouseType } from '@/features/warehouses/model/warehouse.constants'

// 서버 응답, 요청

// 목록,등록,수정,상태 변경,내 소속 창고 공통 요약 DTO (WarehouseSummaryResponse)
export type WarehouseSummaryDto = {
  id: number
  code: string
  name: string
  type: WarehouseType
  supplyWarehouseId: number | null
  supplyWarehouseName: string | null
  address: string | null
  active: boolean
}

export type WarehouseListRequest = {
  keyword?: string
  type?: WarehouseType
  active?: boolean
  supplyWarehouseId?: number
  sort: string
  page: number
  size: number
}

// 화면용 모델 (서버 null은 Repository에서 정리)

export type Warehouse = {
  id: number
  code: string
  name: string
  type: WarehouseType
  // HQ는 소속 권역이 없어 null
  supplyWarehouseId: number | null
  supplyWarehouseName: string
  address: string
  isActive: boolean
}

export type WarehousePage = {
  warehouses: Warehouse[]
  page: number
  totalElements: number
  totalPages: number
  hasNext: boolean
}
