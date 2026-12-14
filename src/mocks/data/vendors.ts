export type MockVendor = {
  id: number
  code: string
  name: string
  active: boolean
}

// [code, 공급사명, 활성]
type VendorSeed = [string, string, boolean]
const VENDOR_SEEDS: VendorSeed[] = [
  ['VD-001', '모비스코리아', true],
  ['VD-002', '만도오토', true],
  ['VD-003', '한라엔진부품', true],
  ['VD-004', '동방전장', true],
  ['VD-005', '코리아타이어', true],
  ['VD-006', '동남자동차부품', false],
  ['VD-007', '대한모터부품', true],
  ['VD-008', '세원필터', true],
]

// 새로고침하면 처음 상태로 돌아간다
export const mockVendors: MockVendor[] = VENDOR_SEEDS.map(([code, name, active], index) => ({
  id: index + 1,
  code,
  name,
  active,
}))

export function findMockVendor(id: number): MockVendor | undefined {
  return mockVendors.find((vendor) => vendor.id === id)
}

// VendorOptionResponse
export function toVendorOptionDto(vendor: MockVendor) {
  return { id: vendor.id, code: vendor.code, name: vendor.name, active: vendor.active }
}
