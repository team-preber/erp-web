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

// 상세 전용 DTO (API WH-02). 소속 권역 코드가 있고, branchCount는 HQ 응답에만 온다
export type WarehouseDetailDto = {
  id: number
  code: string
  name: string
  type: WarehouseType
  supplyWarehouseId: number | null
  supplyWarehouseCode: string | null
  supplyWarehouseName: string | null
  address: string | null
  active: boolean
  branchCount?: number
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

// 등록, 수정 요청
// 창고코드는 서버가 유형에 맞게 만들고 이후엔 바꿀 수 없게
// HQ는 supplyWarehouseId를 null로, BRANCH는 활성 HQ의 id를 보낸다. PUT은 전체 교체라 address도 항상 보낸다
export type WarehouseCreateRequest = {
  name: string
  type: WarehouseType
  supplyWarehouseId: number | null
  address: string | null
}

// 유형은 등록 후 바꿀 수 없어 수정 요청에는 없다
export type WarehouseUpdateRequest = Omit<WarehouseCreateRequest, 'type'>

export type ChangeWarehouseStatusRequest = {
  active: boolean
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

export type WarehouseDetail = Warehouse & {
  supplyWarehouseCode: string
  // 담당 지점 수 (활성,비활성 모두). 지점 창고는 null
  branchCount: number | null
}
