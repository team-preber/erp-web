import { expect, test, type Page } from '@playwright/test'
import { authFile } from '../fixtures/accounts'
import { PROCESSING_TIMEOUT } from '../fixtures/ui'

test.use({ storageState: authFile('HQ_STAFF') })

const ITEM_SKU = 'BRK-PAD-FR-001'
const ITEM_NAME = '브레이크 패드 (전륜)'
const QUANTITY = 7

function seoulDate(days = 0) {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000)
  return date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
}

function toNumber(text: string) {
  return Number(text.replace(/[^\d-]/g, ''))
}

async function pickOption(page: Page, comboboxName: string) {
  await page.getByRole('combobox', { name: comboboxName }).click()
  await page.getByRole('option').nth(1).click()
  await expect(page.getByRole('combobox', { name: comboboxName })).not.toHaveText(/선택$/)
}

test.describe('TC-PO-01, TC-PO-03 구매 주문 등록부터 입고까지', () => {
  test('등록, 확정, 입고 후 재고 이력에 입고가 남는다', async ({ page }) => {
    // 등록
    await page.goto('/purchase-orders')
    await page.getByRole('link', { name: '구매 주문 등록' }).click()
    await expect(page.getByRole('heading', { level: 1, name: '구매 주문 등록' })).toBeVisible()

    await pickOption(page, '공급사')
    const warehouseName =
      (await page.getByRole('combobox', { name: '납품 창고' }).textContent()) ?? ''
    await pickOption(page, '납품 창고')
    const pickedWarehouse = (
      (await page.getByRole('combobox', { name: '납품 창고' }).textContent()) ?? warehouseName
    ).trim()
    await page.getByLabel('도착 희망일').fill(seoulDate(7))
    await page.getByLabel(/메모/).fill('E2E 등록 테스트')

    await page.getByRole('button', { name: '부품 추가' }).click()
    const picker = page.getByRole('dialog', { name: '부품 검색' })
    await picker.getByRole('searchbox', { name: '부품명 또는 부품 코드 검색' }).fill(ITEM_SKU)
    await picker.getByRole('button', { name: '검색' }).click()
    await picker.getByRole('checkbox', { name: `${ITEM_SKU} ${ITEM_NAME}` }).check()
    await picker.getByRole('button', { name: '1개 추가' }).click()
    await expect(picker).toBeHidden()

    await page.getByLabel(`${ITEM_NAME} 수량`).fill(String(QUANTITY))
    await expect(page.getByLabel(`${ITEM_NAME} 단가`)).not.toHaveValue('')

    await page.getByRole('button', { name: '등록', exact: true }).click()
    const done = page.getByRole('dialog', { name: '등록 완료' })
    await expect(done).toBeVisible()
    const orderNumber = (await done.textContent())?.match(/PO-[\d-]+/)?.[0]
    expect(orderNumber, '등록 완료 안내에 주문 번호가 보여야 한다').toBeTruthy()
    await done.getByRole('button', { name: '목록으로' }).click()

    // 목록에서 방금 만든 주문으로
    await page.getByRole('link', { name: orderNumber!, exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: orderNumber })).toBeVisible()
    await expect(page.getByRole('button', { name: '확정', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '입고 처리' })).toBeHidden()

    // 확정
    await page.getByRole('button', { name: '확정', exact: true }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: '확정', exact: true }).click()
    await expect(page.getByText(`${orderNumber} 확정 완료`)).toBeVisible()

    // 확정 후에는 목록으로 돌아가므로 다시 연다
    await expect(page.getByRole('heading', { level: 1, name: '구매 주문' })).toBeVisible()
    const listRow = page.getByRole('row').filter({ hasText: orderNumber })
    await expect(listRow).toContainText('승인')
    await page.getByRole('link', { name: orderNumber!, exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: orderNumber })).toBeVisible()
    await expect(page.getByRole('button', { name: '입고 처리' })).toBeVisible()
    await expect(page.getByRole('button', { name: '확정', exact: true })).toBeHidden()

    // 입고
    await page.getByRole('button', { name: '입고 처리' }).click()
    const receive = page.getByRole('dialog', { name: '입고 처리' })
    await expect(receive.getByLabel('입고 일자')).toHaveValue(seoulDate())
    const row = receive.getByRole('row').filter({ hasText: ITEM_NAME })
    const cells = row.getByRole('cell')
    const stockBefore = toNumber((await cells.nth(3).textContent()) ?? '')
    expect(toNumber((await cells.nth(2).textContent()) ?? '')).toBe(QUANTITY)
    expect(toNumber((await cells.nth(4).textContent()) ?? '')).toBe(stockBefore + QUANTITY)
    await receive.getByLabel(/메모/).fill('E2E 입고 테스트')
    await receive.getByRole('button', { name: '입고 확인' }).click()

    // 비동기 서버는 접수(202) 후 재고를 반영하고, 상세가 자동으로 다시 조회해 완료를 알린다
    await expect(receive).toBeHidden()
    await expect(page.getByRole('button', { name: '입고 처리' })).toBeHidden()
    await expect(page.getByText(`${orderNumber} 입고 완료`)).toBeVisible({
      timeout: PROCESSING_TIMEOUT,
    })
    await expect(page.getByText('입고를 처리하고 있습니다', { exact: false })).toBeHidden()

    // 재고 이력에 입고 기록이 남는다
    await page.getByRole('link', { name: '재고 이력' }).click()
    const movement = page
      .getByRole('row')
      .filter({ hasText: ITEM_NAME })
      .filter({ hasText: pickedWarehouse })
      .first()
    await expect(movement).toBeVisible()
    await expect(movement).toContainText(`+${QUANTITY}`)
  })
})
