// 목록 조회 화면 공통: 페이지당 10, 20, 50 (기본 20)
export const LIST_PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
] as const

export const LIST_DEFAULT_PAGE_SIZE = 20

// URL의 size가 선택지에 없으면 기본값으로
export function toListPageSize(size: number): number {
  return LIST_PAGE_SIZE_OPTIONS.some((option) => Number(option.value) === size)
    ? size
    : LIST_DEFAULT_PAGE_SIZE
}
