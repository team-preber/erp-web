import { expect, type Page } from '@playwright/test'

// 테스트에 쓰는 부품. 실서버에 이 부품이 없으면 E2E_ITEM_SKU로 바꾼다
export const ITEM_SKU = process.env.E2E_ITEM_SKU ?? 'BRK-PAD-FR-001'

// 한국 시간 기준 오늘에서 days만큼 뒤 날짜 (YYYY-MM-DD)
export function seoulDate(days = 0) {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
  return date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
}

// 부품 검색 창에서 부품 코드로 찾아 하나를 담고, 화면에 보이는 부품명을 돌려준다
export async function pickItem(page: Page, sku = ITEM_SKU) {
  await page.getByRole('button', { name: '부품 추가' }).click()
  const picker = page.getByRole('dialog', { name: '부품 검색' })
  await picker.getByRole('searchbox', { name: '부품명 또는 부품 코드 검색' }).fill(sku)
  await picker.getByRole('button', { name: '검색' }).click()
  const checkbox = picker.getByRole('checkbox', { name: new RegExp(`^${sku} `) })
  const label = (await checkbox.getAttribute('aria-label')) ?? ''
  await checkbox.check()
  await picker.getByRole('button', { name: '1개 추가' }).click()
  await expect(picker).toBeHidden()
  return label.slice(sku.length + 1).replace(' (이미 추가됨)', '')
}

// 알림(Toast)에서 주문 번호를 읽는다. 예: "SO-2026-0012 발주 요청을 등록했습니다"
// 비동기 처리(접수 후 완료)를 기다릴 때 쓰는 대기 시간
export const PROCESSING_TIMEOUT = 30_000

export async function readOrderNumber(page: Page, pattern: RegExp, timeout?: number) {
  const toast = page.getByRole('region', { name: 'Notifications' }).getByText(pattern).first()
  await expect(toast).toBeVisible({ timeout })
  const text = (await toast.textContent()) ?? ''
  const orderNumber = text.split(' ')[0]
  expect(orderNumber, '알림에 주문 번호가 보여야 한다').toBeTruthy()
  return orderNumber
}

// "1,234", "−5" 같은 화면 숫자를 number로
export function toNumber(text: string | null) {
  const value = (text ?? '').replace(/[−–]/g, '-').replace(/[^\d-]/g, '')
  return Number(value)
}

type MovementQuery = {
  itemName: string
  warehouseName?: string
  typeLabel: string
  quantityText: string
}

// 재고 이력 화면에서 부품, 창고, 유형, 수량이 맞는 가장 최근 행을 찾는다
export function movementRow(
  page: Page,
  { itemName, warehouseName, typeLabel, quantityText }: MovementQuery,
) {
  let row = page.getByRole('row').filter({ hasText: itemName })
  if (warehouseName) row = row.filter({ hasText: warehouseName })
  return row.filter({ hasText: typeLabel }).filter({ hasText: quantityText }).first()
}
