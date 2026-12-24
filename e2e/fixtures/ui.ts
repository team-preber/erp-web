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
export async function readOrderNumber(page: Page, pattern: RegExp) {
  const toast = page.getByRole('region', { name: 'Notifications' }).getByText(pattern).first()
  await expect(toast).toBeVisible()
  const text = (await toast.textContent()) ?? ''
  const orderNumber = text.split(' ')[0]
  expect(orderNumber, '알림에 주문 번호가 보여야 한다').toBeTruthy()
  return orderNumber
}
