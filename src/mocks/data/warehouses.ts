import type { WarehouseType } from '@/features/warehouses/model/warehouse.constants'
import type { MockUser } from '@/mocks/data/users'
import { isBranchRole } from '@/shared/auth/permissions'

export type MockWarehouse = {
  id: number
  code: string
  name: string
  type: WarehouseType
  supplyWarehouseId: number | null
  address: string | null
  active: boolean
}

// [code, 창고명, 주소]
type HqSeed = [string, string, string]
const HQ_SEEDS: HqSeed[] = [
  ['WH-HQ-001', '서울 창고', '서울특별시 영등포구'],
  ['WH-HQ-002', '부산 창고', '부산광역시 강서구 미음동'],
  ['WH-HQ-003', '광주 창고', '광주광역시 광산구 평동'],
  ['WH-HQ-004', '대전 창고', '대전광역시 대덕구 대화동'],
  ['WH-HQ-005', '대구 창고', '대구광역시 달성군 논공읍'],
]

// [지점명, 소속 권역 id, 주소]
type BranchSeed = [string, number, string]
const BRANCH_SEEDS: BranchSeed[] = [
  ['서울 강남지점', 1, '서울특별시 강남구 테헤란로'],
  ['서울 서초지점', 1, '서울특별시 서초구 서초동'],
  ['서울 송파지점', 1, '서울특별시 송파구 잠실동'],
  ['서울 강동지점', 1, '서울특별시 강동구 천호동'],
  ['서울 마포지점', 1, '서울특별시 마포구 공덕동'],
  ['서울 영등포지점', 1, '서울특별시 영등포구 여의도동'],
  ['서울 구로지점', 1, '서울특별시 구로구 구로동'],
  ['서울 강서지점', 1, '서울특별시 강서구 화곡동'],
  ['서울 노원지점', 1, '서울특별시 노원구 상계동'],
  ['서울 성북지점', 1, '서울특별시 성북구 길음동'],
  ['서울 은평지점', 1, '서울특별시 은평구 불광동'],
  ['서울 관악지점', 1, '서울특별시 관악구 봉천동'],
  ['서울 장안평지점', 1, '서울특별시 동대문구 장안동'],
  ['서울 용산지점', 1, '서울특별시 용산구 한강로동'],
  ['서울 광진지점', 1, '서울특별시 광진구 자양동'],
  ['서울 중랑지점', 1, '서울특별시 중랑구 면목동'],
  ['성남 분당지점', 1, '경기도 성남시 분당구 정자로'],
  ['수원 영통지점', 1, '경기도 수원시 영통구 영통동'],
  ['수원 장안지점', 1, '경기도 수원시 장안구 정자동'],
  ['용인 수지지점', 1, '경기도 용인시 수지구 풍덕천동'],
  ['용인 기흥지점', 1, '경기도 용인시 기흥구 구갈동'],
  ['고양 일산지점', 1, '경기도 고양시 일산동구 장항동'],
  ['부천 중동지점', 1, '경기도 부천시 원미구 중동'],
  ['안양 평촌지점', 1, '경기도 안양시 동안구 평촌동'],
  ['화성 동탄지점', 1, '경기도 화성시 동탄대로'],
  ['평택 비전지점', 1, '경기도 평택시 비전동'],
  ['의정부 민락지점', 1, '경기도 의정부시 민락동'],
  ['남양주 다산지점', 1, '경기도 남양주시 다산동'],
  ['김포 장기지점', 1, '경기도 김포시 장기동'],
  ['파주 운정지점', 1, '경기도 파주시 운정동'],
  ['인천 송도지점', 1, '인천광역시 연수구 송도동'],
  ['인천 부평지점', 1, '인천광역시 부평구 부평동'],
  ['인천 구월지점', 1, '인천광역시 남동구 구월동'],
  ['인천 청라지점', 1, '인천광역시 서구 청라동'],
  ['춘천 석사지점', 1, '강원특별자치도 춘천시 석사동'],
  ['원주 무실지점', 1, '강원특별자치도 원주시 무실동'],
  ['강릉 교동지점', 1, '강원특별자치도 강릉시 교동'],
  ['부산 광안리지점', 2, '부산광역시 수영구 광안동'],
  ['부산 해운대지점', 2, '부산광역시 해운대구 우동'],
  ['부산 서면지점', 2, '부산광역시 부산진구 부전동'],
  ['부산 사상지점', 2, '부산광역시 사상구 괘법동'],
  ['부산 동래지점', 2, '부산광역시 동래구 온천동'],
  ['부산 하단지점', 2, '부산광역시 사하구 하단동'],
  ['부산 명지지점', 2, '부산광역시 강서구 명지동'],
  ['울산 삼산지점', 2, '울산광역시 남구 삼산동'],
  ['울산 무거지점', 2, '울산광역시 남구 무거동'],
  ['울산 호계지점', 2, '울산광역시 북구 호계동'],
  ['창원 상남지점', 2, '경상남도 창원시 성산구 상남동'],
  ['창원 마산지점', 2, '경상남도 창원시 마산회원구 양덕동'],
  ['김해 장유지점', 2, '경상남도 김해시 장유동'],
  ['진주 평거지점', 2, '경상남도 진주시 평거동'],
  ['양산 물금지점', 2, '경상남도 양산시 물금읍'],
  ['광주 상무지점', 3, '광주광역시 서구 치평동'],
  ['광주 수완지점', 3, '광주광역시 광산구 수완동'],
  ['광주 첨단지점', 3, '광주광역시 광산구 쌍암동'],
  ['전주 효자지점', 3, '전북특별자치도 전주시 완산구 효자동'],
  ['군산 수송지점', 3, '전북특별자치도 군산시 수송동'],
  ['순천 연향지점', 3, '전라남도 순천시 연향동'],
  ['여수 학동지점', 3, '전라남도 여수시 학동'],
  ['제주 노형지점', 3, '제주특별자치도 제주시 노형동'],
  ['대전 둔산지점', 4, '대전광역시 서구 둔산동'],
  ['대전 유성지점', 4, '대전광역시 유성구 봉명동'],
  ['대전 대흥지점', 4, '대전광역시 중구 대흥동'],
  ['세종 나성지점', 4, '세종특별자치시 나성동'],
  ['청주 율량지점', 4, '충청북도 청주시 청원구 율량동'],
  ['청주 가경지점', 4, '충청북도 청주시 흥덕구 가경동'],
  ['충주 연수지점', 4, '충청북도 충주시 연수동'],
  ['천안 불당지점', 4, '충청남도 천안시 서북구 불당동'],
  ['천안 두정지점', 4, '충청남도 천안시 서북구 두정동'],
  ['아산 배방지점', 4, '충청남도 아산시 배방읍'],
  ['서산 예천지점', 4, '충청남도 서산시 예천동'],
  ['대구 수성지점', 5, '대구광역시 수성구 범어동'],
  ['대구 동성로지점', 5, '대구광역시 중구 동성로'],
  ['대구 칠곡지점', 5, '대구광역시 북구 구암동'],
  ['대구 상인지점', 5, '대구광역시 달서구 상인동'],
  ['대구 율하지점', 5, '대구광역시 동구 율하동'],
  ['포항 양덕지점', 5, '경상북도 포항시 북구 양덕동'],
  ['구미 인동지점', 5, '경상북도 구미시 인동동'],
  ['경주 황성지점', 5, '경상북도 경주시 황성동'],
  ['안동 옥동지점', 5, '경상북도 안동시 옥동'],
]

// 폐점한 지점 (비활성)
const INACTIVE_BRANCH_CODES = new Set(['WH-BR-016'])

export const mockWarehouses: MockWarehouse[] = [
  ...HQ_SEEDS.map(([code, name, address], index) => ({
    id: index + 1,
    code,
    name,
    type: 'HQ' as const,
    supplyWarehouseId: null,
    address,
    active: true,
  })),
  ...BRANCH_SEEDS.map(([name, supplyWarehouseId, address], index) => {
    const code = `WH-BR-${String(index + 1).padStart(3, '0')}`
    return {
      id: 102 + index,
      code,
      name,
      type: 'BRANCH' as const,
      supplyWarehouseId,
      address,
      active: !INACTIVE_BRANCH_CODES.has(code),
    }
  }),
]

export function findMockWarehouse(id: number): MockWarehouse | undefined {
  return mockWarehouses.find((warehouse) => warehouse.id === id)
}

// 지점 역할 사용자의 소속 창고 (사용자 소속명과 같은 이름의 지점). 본사 역할이면 undefined
export function findMockMyWarehouse(user: MockUser): MockWarehouse | undefined {
  if (!isBranchRole(user.role)) return undefined
  return mockWarehouses.find(
    (warehouse) => warehouse.type === 'BRANCH' && warehouse.name === user.tenancyName,
  )
}

// WarehouseSummaryResponse 모양으로 바꾼다 (소속 권역명은 현재 권역 이름으로 채움)
export function toWarehouseSummaryDto(warehouse: MockWarehouse) {
  const supply =
    warehouse.supplyWarehouseId === null
      ? undefined
      : findMockWarehouse(warehouse.supplyWarehouseId)
  return {
    id: warehouse.id,
    code: warehouse.code,
    name: warehouse.name,
    type: warehouse.type,
    supplyWarehouseId: warehouse.supplyWarehouseId,
    supplyWarehouseName: supply?.name ?? null,
    address: warehouse.address,
    active: warehouse.active,
  }
}

// WarehouseDetailResponse 모양. branchCount는 HQ에만, 활성/비활성 지점 모두 센다
export function toWarehouseDetailDto(warehouse: MockWarehouse) {
  const supply =
    warehouse.supplyWarehouseId === null
      ? undefined
      : findMockWarehouse(warehouse.supplyWarehouseId)
  const summary = toWarehouseSummaryDto(warehouse)
  const detail = { ...summary, supplyWarehouseCode: supply?.code ?? null }
  if (warehouse.type !== 'HQ') return detail
  return {
    ...detail,
    branchCount: mockWarehouses.filter((branch) => branch.supplyWarehouseId === warehouse.id)
      .length,
  }
}

// 진행 중인 주문이 있다고 보는 창고: 부산 창고 · 서울 강남지점 → 비활성화가 409 WAREHOUSE_IN_USE
// 재고만 남은 창고(나머지)는 비활성화할 수 있다
export const MOCK_WAREHOUSE_IDS_WITH_OPEN_ORDERS = new Set([2, 102])

// 서버가 유형에 맞게 붙이는 다음 창고코드. 규칙은 서버쪽에서
export function nextMockWarehouseCode(type: 'HQ' | 'BRANCH'): string {
  const prefix = type === 'HQ' ? 'WH-HQ-' : 'WH-BR-'
  const last = Math.max(
    0,
    ...mockWarehouses
      .filter((warehouse) => warehouse.code.startsWith(prefix))
      .map((warehouse) => Number(warehouse.code.slice(prefix.length))),
  )
  return `${prefix}${String(last + 1).padStart(3, '0')}`
}

export function nextMockWarehouseId(): number {
  return Math.max(...mockWarehouses.map((warehouse) => warehouse.id)) + 1
}
