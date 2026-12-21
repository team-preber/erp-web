import { findMockCategory } from '@/mocks/data/items'

export type MockPaymentTerms = 'NET_30' | 'NET_45' | 'PREPAID'

export type MockVendor = {
  id: number
  code: string
  name: string
  // 담당 대분류 id (부품 마스터 대분류)
  categoryIds: number[]
  contactName: string | null
  phone: string | null
  orderEmail: string | null
  paymentTerms: MockPaymentTerms | null
  address: string | null
  memo: string | null
  active: boolean
}

// 대분류 id: 엔진 10, 점화 20, 제동 30, 동력전달 40, 현가·조향 50, 전장 60, 외장·기타 70
// [code, 공급사명, 담당 대분류, 담당자, 연락처, 결제 조건, 주소, 메모, 활성]
type VendorSeed = [
  string,
  string,
  number[],
  string | null,
  string | null,
  MockPaymentTerms | null,
  string | null,
  string | null,
  boolean,
]
const VENDOR_SEEDS: VendorSeed[] = [
  [
    'VD-001',
    '모비스코리아',
    [10, 30, 60, 50],
    '김태훈',
    '02-1234-5678',
    'NET_30',
    '서울특별시 강남구 역삼동',
    null,
    true,
  ],
  [
    'VD-002',
    '만도오토',
    [30],
    '이수진',
    '031-555-1212',
    'NET_30',
    '경기도 평택시 청북읍',
    null,
    true,
  ],
  [
    'VD-003',
    '한라엔진부품',
    [10, 30],
    '박정호',
    '051-777-3300',
    'NET_45',
    '부산광역시 사상구',
    '부산 창고 직납 가능',
    true,
  ],
  [
    'VD-004',
    '동방전장',
    [60, 20],
    '최영미',
    '053-444-9900',
    'NET_30',
    '대구광역시 달서구',
    '대구 창고 전장 부품 주 공급처',
    true,
  ],
  [
    'VD-005',
    '코리아타이어',
    [70],
    '정민호',
    '061-222-5500',
    'PREPAID',
    '전라남도 광양시',
    null,
    true,
  ],
  [
    'VD-006',
    '동남자동차부품',
    [10],
    '한승호',
    '032-111-2200',
    'NET_30',
    '인천광역시 부평구',
    null,
    false,
  ],
  ['VD-007', '대한모터부품', [40, 50], '오세진', '031-888-4400', 'NET_45', null, null, true],
  // 담당자, 연락처, 결제 조건이 비어 있는 기존 공급사
  ['VD-008', '세원필터', [10], null, null, null, null, '담당자 정보 확인 필요', true],
  [
    'VD-009',
    '신성브레이크',
    [30],
    '윤가람',
    '055-321-7788',
    'NET_30',
    '경상남도 창원시 성산구',
    null,
    true,
  ],
  [
    'VD-010',
    '우진점화플러그',
    [20],
    '장하늘',
    '041-654-2020',
    'PREPAID',
    '충청남도 아산시',
    null,
    true,
  ],
  [
    'VD-011',
    '태광서스펜션',
    [50, 40],
    '서민재',
    '054-777-1100',
    'NET_45',
    '경상북도 경주시',
    null,
    true,
  ],
  [
    'VD-012',
    '금호전장부품',
    [60],
    '문지수',
    '062-333-9090',
    'NET_30',
    '광주광역시 광산구',
    '2026년 거래 중단',
    false,
  ],
]

// 새로고침하면 처음 상태로 돌아간다
export const mockVendors: MockVendor[] = VENDOR_SEEDS.map(
  ([code, name, categoryIds, contactName, phone, paymentTerms, address, memo, active], index) => ({
    id: index + 1,
    code,
    name,
    categoryIds,
    contactName,
    phone,
    orderEmail: contactName ? `order@${code.toLowerCase().replace('-', '')}.co.kr` : null,
    paymentTerms,
    address,
    memo,
    active,
  }),
)

export function findMockVendor(id: number): MockVendor | undefined {
  return mockVendors.find((vendor) => vendor.id === id)
}

// 시퀀스처럼 지금까지 쓴 가장 큰 번호 다음. 최소 3자리, 999 다음은 VD-1000
export function nextMockVendorCode(): string {
  const max = Math.max(0, ...mockVendors.map((vendor) => Number(vendor.code.slice(3))))
  return `VD-${String(max + 1).padStart(3, '0')}`
}

// VendorOptionResponse
export function toVendorOptionDto(vendor: MockVendor) {
  return { id: vendor.id, code: vendor.code, name: vendor.name, active: vendor.active }
}

// VendorResponse. 최근 확정 시각은 구매 주문에서 계산해 넘겨받는다
export function toVendorDto(vendor: MockVendor, lastConfirmedAt: string | null) {
  return {
    id: vendor.id,
    code: vendor.code,
    name: vendor.name,
    categories: vendor.categoryIds.map((categoryId) => ({
      categoryId,
      categoryName: findMockCategory(categoryId)?.name ?? 'unknown',
    })),
    contactName: vendor.contactName,
    phone: vendor.phone,
    paymentTerms: vendor.paymentTerms,
    active: vendor.active,
    lastConfirmedAt,
  }
}
