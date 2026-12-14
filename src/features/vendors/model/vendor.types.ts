// 서버 응답, 요청

// 공급사 선택 목록 한 줄 (VendorOptionResponse)
export type VendorOptionDto = {
  id: number
  code: string
  name: string
  active: boolean
}

// active 생략: 거래 중단 포함 전체, true: 활성만 (신규 주문)
export type VendorOptionsRequest = {
  active?: boolean
}

// 화면 모델

export type VendorOption = {
  id: number
  code: string
  name: string
  isActive: boolean
}
