// 공통 성공 응답 래퍼 (공통 규약 v0.4 2.2). data만 Repository에서 꺼내 쓴다
export type ApiResponse<T> = {
  status: number
  data: T
}

// 공통 페이지 응답. page는 0부터 시작하고, 화면 표시 번호는 page + 1
export type PageResponse<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  hasNext: boolean
}
