import { expect, test, type Page } from '@playwright/test'
import { authFile } from '../fixtures/accounts'

// 목 서버는 탭마다 데이터가 따로라 두 창으로 충돌을 만들 수 없다
// 그래서 같은 탭 안에서 다른 사용자(관리자) 토큰으로 조정 API를 먼저 불러, 열어 둔 창의 version을 낡게 만든다
// 실서버에서는 QA-22처럼 두 계정, 두 창으로 수동 확인한다
test.skip(!!process.env.E2E_BASE_URL, '목 서버 전용 (목 토큰으로 다른 사용자를 흉내 낸다)')
test.use({ storageState: authFile('HQ_MANAGER') })

const ITEM_SKU = 'BRK-PAD-FR-001'
const OTHER_USER_QUANTITY = 5
const MY_QUANTITY = 4

function toNumber(text: string | null) {
  return Number((text ?? '').replace(/[^\d-]/g, ''))
}

// 재고 조정 창에 증가 4를 입력해 둔 채로, 다른 사용자가 같은 재고를 먼저 +5 조정한다
async function openAdjustAndLoseRace(page: Page) {
  await page.goto('/inventory')
  await page.getByRole('searchbox', { name: '부품명 또는 코드 검색' }).fill(ITEM_SKU)
  await page.getByRole('button', { name: '검색' }).click()
  const row = page.getByRole('row').filter({ hasText: ITEM_SKU }).first()
  await row.click()
  const before = toNumber(await row.getByRole('cell').nth(3).textContent())

  // 조정 창을 열 때 받는 현재고와 version
  const currentResponse = page.waitForResponse(/\/stocks\/current-quantity\?/)
  await page.getByRole('button', { name: '재고 조정' }).click()
  const response = await currentResponse
  const params = new URL(response.url()).searchParams
  const { data } = (await response.json()) as { data: { version: number | null } }

  const dialog = page.getByRole('dialog', { name: '재고 조정' })
  await dialog.getByRole('radio', { name: '증가 (+)' }).check()
  await dialog.getByRole('textbox', { name: '조정 수량' }).fill(String(MY_QUANTITY))
  await dialog.getByRole('combobox', { name: '사유' }).click()
  await page.getByRole('option', { name: '입고 누락' }).click()

  // 같은 version으로 먼저 저장 → 성공하고 version이 올라간다
  const otherStatus = await page.evaluate(
    async ({ itemId, warehouseId, version, quantity }) => {
      const result = await fetch('/api/v1/stocks/adjustments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer mock.ADMIN',
          'Idempotency-Key': crypto.randomUUID(),
        },
        body: JSON.stringify({
          itemId,
          warehouseId,
          adjustmentType: 'INCREASE',
          quantity,
          reason: 'MISSING_RECEIPT',
          memo: null,
          version,
        }),
      })
      return result.status
    },
    {
      itemId: Number(params.get('itemId')),
      warehouseId: Number(params.get('warehouseId')),
      version: data.version,
      quantity: OTHER_USER_QUANTITY,
    },
  )
  expect(otherStatus).toBeLessThan(300)

  // 내 저장은 409
  await dialog.getByRole('button', { name: '조정 저장' }).click()
  return { row, dialog, before, afterOther: before + OTHER_USER_QUANTITY }
}

test.describe('ERP-302 재고 조정 버전 충돌', () => {
  test('바뀐 수량을 안내하고, 다시 저장하면 최신 재고 기준으로 반영된다', async ({ page }) => {
    const { row, dialog, before, afterOther } = await openAdjustAndLoseRace(page)

    // 창은 열린 채로 입력은 유지되고, 바뀐 수량 안내와 최신 현재고, 다시 계산한 예상 재고가 보인다
    await expect(dialog.getByRole('alert')).toContainText('다른 사용자가 먼저 재고를 조정해')
    await expect(dialog.getByRole('alert')).toContainText(`${before} → ${afterOther}`)
    await expect(dialog.getByText('방금 바뀜')).toBeVisible()
    await expect(dialog.getByRole('textbox', { name: '조정 수량' })).toHaveValue(
      String(MY_QUANTITY),
    )
    await expect(dialog.getByText(String(afterOther + MY_QUANTITY), { exact: true })).toBeVisible()

    // 다시 저장하면 최신 version으로 반영된다
    await dialog.getByRole('button', { name: '조정 저장' }).click()
    const final = afterOther + MY_QUANTITY
    await expect(page.getByText(new RegExp(`^재고 조정 완료:.*→ ${final}( |$)`))).toBeVisible()
    await expect(dialog).toBeHidden()
    await expect(row.getByRole('cell').nth(3)).toHaveText(String(final))
  })

  test('충돌 뒤 저장하지 않고 닫아도 재고 목록은 최신 수량으로 바뀐다', async ({ page }) => {
    const { row, dialog, afterOther } = await openAdjustAndLoseRace(page)
    await expect(dialog.getByText('방금 바뀜')).toBeVisible()

    await dialog.getByRole('button', { name: '취소' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: '변경 폐기 후 닫기' }).click()
    await expect(dialog).toBeHidden()
    await expect(row.getByRole('cell').nth(3)).toHaveText(String(afterOther))
  })
})
