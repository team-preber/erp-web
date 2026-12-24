// 값이 없을 때 화면에 보여 주는 글자. 목록 표에서는 칸 가운데에 둔다
export const EMPTY_TEXT = '-'

export function isEmptyText(text: string) {
  return text === EMPTY_TEXT
}
