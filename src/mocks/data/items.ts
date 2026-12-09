type MockCategory = {
  id: number
  code: string
  name: string
  parentCategoryId: number | null
}

export type MockItem = {
  id: number
  sku: string
  name: string
  categoryId: number
  barcode: string | null
  description: string | null
  unit: string
  defaultSafetyQuantity: number
  unitPrice: number
  active: boolean
  createdAt: string
  updatedAt: string
}

const CATEGORY_TIMESTAMP = '2026-01-01T09:00:00+09:00'

export const mockCategories: MockCategory[] = [
  { id: 10, code: 'ENG', name: '엔진', parentCategoryId: null },
  { id: 20, code: 'IGN', name: '점화', parentCategoryId: null },
  { id: 30, code: 'BRK', name: '제동', parentCategoryId: null },
  { id: 40, code: 'PWT', name: '동력전달', parentCategoryId: null },
  { id: 50, code: 'SUS', name: '현가·조향', parentCategoryId: null },
  { id: 60, code: 'ELC', name: '전장', parentCategoryId: null },
  { id: 70, code: 'EXT', name: '외장·기타', parentCategoryId: null },
  { id: 11, code: 'ENG-OIL', name: '오일', parentCategoryId: 10 },
  { id: 12, code: 'ENG-FLT', name: '필터', parentCategoryId: 10 },
]

// [sku, 부품명, categoryId, 단위, 기본 안전재고, 단가, 활성]
type ItemSeed = [string, string, number, string, number, number, boolean]

const ITEM_SEEDS: ItemSeed[] = [
  ['ENG-OIL-5W30-1L', '엔진오일 5W-30 1L', 11, 'EA', 50, 8500, true],
  ['ENG-OIL-5W30-4L', '엔진오일 5W-30 4L', 11, 'EA', 30, 28000, true],
  ['ENG-OIL-0W20-4L', '엔진오일 0W-20 4L', 11, 'EA', 20, 35000, true],
  ['ENG-OIL-15W40-4L', '엔진오일 15W-40 4L', 11, 'EA', 0, 26000, false],
  ['MIS-OIL-ATF-4L', '미션오일 ATF 4L', 11, 'EA', 18, 32000, true],
  ['GEAR-OIL-75W90-1L', '기어오일 75W-90 1L', 11, 'EA', 15, 9500, true],
  ['OIL-FLT-001', '오일필터', 12, 'EA', 80, 3200, true],
  ['AIR-FLT-002', '에어필터', 12, 'EA', 60, 4500, true],
  ['CAB-FLT-003', '캐빈필터', 12, 'EA', 45, 8000, true],
  ['FUEL-FLT-004', '연료필터', 12, 'EA', 30, 12500, true],
  ['SPK-PLG-IRD-04', '스파크플러그 이리듐 4P', 20, 'SET', 20, 28000, true],
  ['SPK-PLG-PLT-04', '스파크플러그 백금 4P', 20, 'SET', 15, 22000, true],
  ['IGN-COIL-V6-01', '점화코일 V6 엔진용', 20, 'EA', 12, 45000, true],
  ['PLG-CBL-SET-01', '플러그케이블 세트', 20, 'SET', 18, 18000, true],
  ['BRK-PAD-FR-001', '브레이크 패드 (전륜)', 30, 'SET', 25, 38500, true],
  ['BRK-PAD-RR-001', '브레이크 패드 (후륜)', 30, 'SET', 25, 35000, true],
  ['BRK-DSC-FR-001', '브레이크 디스크 (전륜)', 30, 'EA', 10, 68000, true],
  ['BRK-DSC-RR-001', '브레이크 디스크 (후륜)', 30, 'EA', 10, 58000, true],
  ['BRK-CAL-FR-001', '브레이크 캘리퍼 (전륜)', 30, 'EA', 6, 145000, true],
  ['BRK-FLU-DOT4-1L', '브레이크 액 DOT4 1L', 30, 'EA', 35, 6500, true],
  ['CLT-DSK-MED-01', '클러치 디스크 (중형)', 40, 'EA', 10, 145000, true],
  ['CLT-CVR-MED-01', '클러치 커버 (중형)', 40, 'EA', 8, 98000, true],
  ['TIM-BLT-V6-02', '타이밍벨트 V6 엔진용', 40, 'EA', 15, 32000, true],
  ['CV-JNT-FR-01', 'CV조인트 (전륜)', 40, 'EA', 8, 88000, true],
  ['DRV-SHF-RR-01', '드라이브샤프트 (후륜)', 40, 'EA', 6, 165000, true],
  ['SHK-ABS-FR-11', '쇼크업소버 (전륜)', 50, 'EA', 12, 82000, true],
  ['SHK-ABS-RR-11', '쇼크업소버 (후륜)', 50, 'EA', 12, 78000, true],
  ['SPR-COL-FR-01', '스프링 (전륜)', 50, 'EA', 10, 45000, true],
  ['TIE-ROD-LH-01', '타이로드 (좌)', 50, 'EA', 15, 22000, true],
  ['STB-LNK-FR-01', '스태빌라이저 링크 (전륜)', 50, 'EA', 18, 18500, true],
  ['BAT-12V-60', '배터리 12V 60Ah', 60, 'EA', 15, 95000, true],
  ['BAT-12V-80', '배터리 12V 80Ah', 60, 'EA', 12, 115000, true],
  ['HLT-LED-LH-01', '헤드라이트 LED (좌)', 60, 'EA', 8, 185000, true],
  ['TLT-LED-LH-01', '테일램프 LED (좌)', 60, 'EA', 10, 72000, true],
  ['RLY-12V-30A-01', '릴레이 12V 30A', 60, 'EA', 30, 8500, true],
  ['O2-SNS-UP-01', '산소센서 (상류)', 60, 'EA', 15, 68000, true],
  ['WPR-BLD-24', '와이퍼 블레이드 24인치', 70, 'EA', 40, 12000, true],
  ['WPR-BLD-20', '와이퍼 블레이드 20인치', 70, 'EA', 35, 10000, true],
  ['WPR-BLD-22', '와이퍼 블레이드 22인치', 70, 'EA', 0, 11000, false],
  ['TIR-205-55-16', '타이어 205/55 R16', 70, 'EA', 20, 95000, true],
  ['TIR-225-45-17', '타이어 225/45 R17', 70, 'EA', 15, 135000, true],
  ['WSH-FLU-2L', '워셔액 2L', 70, 'EA', 50, 4500, true],
]

// 수정일 정렬을 확인할 수 있도록 부품마다 하루씩 다르게 둔다
function daysAfterNewYear(days: number): string {
  const date = new Date(Date.UTC(2026, 0, 1 + days, 0, 0))
  return `${date.toISOString().slice(0, 10)}T09:00:00+09:00`
}

// 새로고침하면 처음 상태로 돌아간다
export const mockItems: MockItem[] = ITEM_SEEDS.map(
  ([sku, name, categoryId, unit, safety, price, active], index) => ({
    id: 200 + index,
    sku,
    name,
    categoryId,
    barcode: null,
    description: null,
    unit,
    defaultSafetyQuantity: safety,
    unitPrice: price,
    active,
    createdAt: CATEGORY_TIMESTAMP,
    updatedAt: daysAfterNewYear(index),
  }),
)

// 재고 · 거래 이력이 있다고 보는 부품 (단위를 바꾸면 409 ITEM_UNIT_IN_USE). 오일류 앞 3종
export const MOCK_ITEM_IDS_IN_USE = new Set([200, 201, 202])

export function findMockCategory(categoryId: number): MockCategory | undefined {
  return mockCategories.find((category) => category.id === categoryId)
}

export function toCategoryDto(category: MockCategory) {
  const parent =
    category.parentCategoryId === null ? undefined : findMockCategory(category.parentCategoryId)
  return {
    ...category,
    parentCode: parent?.code ?? null,
    hasChildren: mockCategories.some((child) => child.parentCategoryId === category.id),
    createdAt: CATEGORY_TIMESTAMP,
    updatedAt: CATEGORY_TIMESTAMP,
  }
}

// ItemResponse 모양으로 바꾼다 (분류코드/이름/경로를 붙임)
export function toItemDto(item: MockItem) {
  const category = findMockCategory(item.categoryId)
  const parent =
    category?.parentCategoryId == null ? undefined : findMockCategory(category.parentCategoryId)
  const root = parent ?? category
  return {
    ...item,
    categoryCode: category?.code ?? '',
    categoryName: category?.name ?? '',
    rootCategoryId: root?.id ?? item.categoryId,
    rootCategoryCode: root?.code ?? '',
    rootCategoryName: root?.name ?? '',
    categoryPath: [parent?.name, category?.name].filter((name): name is string => Boolean(name)),
  }
}
