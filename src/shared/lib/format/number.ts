const numberFormatter = new Intl.NumberFormat('ko-KR')

// 천 단위 쉼표 (8400 → "8,400")
export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

// 원화 금액 (8400 → "₩8,400")
export function formatWon(value: number): string {
  return `₩${numberFormatter.format(value)}`
}
