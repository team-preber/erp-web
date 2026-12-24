import { expect, test, type Page } from '@playwright/test'
import { authFile } from '../fixtures/accounts'
import { goMenu } from '../fixtures/salesOrder'
import { ITEM_SKU, movementRow, toNumber } from '../fixtures/ui'

// 재고 직접 조정은 관리자, 본사 매니저만 할 수 있다
test.use({ storageState: authFile('HQ_MANAGER') })

type Adjustment = {
  type: '증가 (+)' | '감소 (−)' | '직접 입력'
  quantity: number
  reason: string
}

// 오른쪽 패널의 재고 조정 창을 열어 한 번 조정하고, 완료 알림의 조정 후 수량을 확인한다
async function adjust(page: Page, { type, quantity, reason }: Adjustment, expectedAfter: number) {
  await page.getByRole('button', { name: '재고 조정' }).click()
  const dialog = page.getByRole('dialog', { name: '재고 조정' })
  await dialog.getByRole('radio', { name: type }).check()
  await dialog.getByRole('textbox', { name: /조정 수량|최종 수량/ }).fill(String(quantity))
  await dialog.getByRole('combobox', { name: '사유' }).click()
  await page.getByRole('option', { name: reason }).click()
  await dialog.getByLabel(/메모/).fill(`QA-07 ${type} ${quantity}`)
  await dialog.getByRole('button', { name: '조정 저장' }).click()

  // 알림: "재고 조정 완료: 부품명, 창고명 → 23 SET"
  const after = expectedAfter.toLocaleString('ko-KR')
  await expect(page.getByText(new RegExp(`^재고 조정 완료:.*→ ${after}( |$)`))).toBeVisible()
  await expect(dialog).toBeHidden()
}

test.describe('QA-07 [IV] 재고 조정 (증가, 감소, 직접 입력) → 재고 이력', () => {
  test('증가, 감소, 직접 입력이 각각 반영되고 사유가 이력에 남는다', async ({ page }) => {
    await page.goto('/inventory')
    await page.getByRole('searchbox', { name: '부품명 또는 코드 검색' }).fill(ITEM_SKU)
    await page.getByRole('button', { name: '검색' }).click()

    // 검색된 첫 재고 행(부품 + 창고)을 골라 오른쪽 패널을 연다
    const row = page.getByRole('row').filter({ hasText: ITEM_SKU }).first()
    await row.click()
    const cells = row.getByRole('cell')
    const itemName = ((await cells.nth(1).textContent()) ?? '').trim()
    const warehouseName = ((await cells.nth(2).textContent()) ?? '').trim()
    const before = toNumber(await cells.nth(3).textContent())

    await adjust(page, { type: '증가 (+)', quantity: 5, reason: '입고 누락' }, before + 5)
    await adjust(page, { type: '감소 (−)', quantity: 2, reason: '파손' }, before + 3)
    const target = before + 13
    await adjust(page, { type: '직접 입력', quantity: target, reason: '실사 보정' }, target)
    await expect(row.getByRole('cell').nth(3)).toHaveText(target.toLocaleString('ko-KR'))

    // 재고 이력: 세 번의 조정이 각각 증감과 사유로 남는다
    await goMenu(page, '재고 이력')
    const expected = [
      { quantityText: '+5', reason: '입고 누락' },
      { quantityText: '−2', reason: '파손' },
      { quantityText: '+10', reason: '실사 보정' },
    ]
    for (const { quantityText, reason } of expected) {
      const movement = movementRow(page, {
        itemName,
        warehouseName,
        typeLabel: '조정',
        quantityText,
      })
      await expect(movement).toBeVisible()
      await movement.click()
      const detail = page.getByRole('dialog')
      await expect(detail).toContainText(reason)
      await detail.getByRole('button', { name: '닫기' }).last().click()
      await expect(detail).toBeHidden()
    }
  })
})
