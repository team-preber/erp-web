import dayjs from 'dayjs'

// 날짜 ("2026-12-03T09:00:00+09:00" → "2026-12-03"). 값이 없거나 형식이 틀리면 빈 문자열
export function formatDate(value: string): string {
  const date = dayjs(value)
  return date.isValid() ? date.format('YYYY-MM-DD') : ''
}

// 날짜와 시각 ("2026-12-03T09:00:00+09:00" → "2026-12-03 09:00")
export function formatDateTime(value: string): string {
  const date = dayjs(value)
  return date.isValid() ? date.format('YYYY-MM-DD HH:mm') : ''
}
