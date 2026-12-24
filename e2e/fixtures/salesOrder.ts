import { expect, type Page } from '@playwright/test'
import { ITEM_SKU, pickItem, readOrderNumber, seoulDate } from './ui'

// 왼쪽 메뉴로 이동한다 (새로고침 없이)
export async function goMenu(page: Page, label: string) {
  await page
    .getByRole('navigation', { name: '주 메뉴' })
    .getByRole('link', { name: label, exact: true })
    .click()
}

// 지점 계정으로 발주 요청을 등록하고, 주문 번호와 부품명을 돌려준다 (내 지점 발주 목록으로 돌아온다)
export async function createBranchOrder(
  page: Page,
  { quantity, memo, sku = ITEM_SKU }: { quantity: number; memo: string; sku?: string },
) {
  await goMenu(page, '내 지점 발주')
  await page.getByRole('link', { name: '발주 요청 등록' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '발주 요청 등록' })).toBeVisible()

  await page.getByLabel('도착 희망일').fill(seoulDate(7))
  await page.getByLabel(/메모/).fill(memo)
  const itemName = await pickItem(page, sku)
  await page.getByLabel(`${itemName} 요청 수량`).fill(String(quantity))

  await page.getByRole('button', { name: '요청 제출' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: '제출' }).click()
  const orderNumber = await readOrderNumber(page, /발주 요청을 등록했습니다/)
  await expect(page.getByRole('heading', { level: 1, name: '내 지점 발주 요청' })).toBeVisible()
  return { orderNumber, itemName }
}

// 메뉴에서 목록을 열고 주문 번호로 상세에 들어간다 (본사: 발주 요청, 지점: 내 지점 발주)
export async function openSalesOrder(
  page: Page,
  menu: '발주 요청' | '내 지점 발주',
  orderNumber: string,
) {
  await goMenu(page, menu)
  await page.getByRole('link', { name: orderNumber, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: orderNumber })).toBeVisible()
}

// 상세 위쪽의 동작 버튼 (요청 취소, 거절, 승인 등)
export function actionButton(page: Page, name: string) {
  return page.getByRole('main').getByRole('button', { name, exact: true })
}
