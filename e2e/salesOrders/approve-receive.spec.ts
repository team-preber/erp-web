import { expect, test } from '@playwright/test'
import { login, switchAccount } from '../fixtures/login'
import { actionButton, goMenu, createBranchOrder, openSalesOrder } from '../fixtures/salesOrder'
import { PROCESSING_TIMEOUT, readOrderNumber } from '../fixtures/ui'

// 지점과 본사가 번갈아 처리하므로, 한 탭에서 로그아웃하고 다른 역할로 다시 로그인한다
const QUANTITY = 2

test.describe('QA-03 [SO] 발주 요청 등록 → 본사 승인 → 도착 확인 → 재고 이력', () => {
  test('승인할 때 출고 창고 재고가 줄고, 도착 확정할 때 지점 재고가 늘어난다', async ({ page }) => {
    // 지점 매니저: 발주 요청
    await login(page, 'BRANCH_MANAGER')
    const { orderNumber } = await createBranchOrder(page, {
      quantity: QUANTITY,
      memo: 'QA-03 E2E 승인 흐름',
    })
    await expect(page.getByRole('row').filter({ hasText: orderNumber })).toContainText('요청')

    // 본사 매니저: 승인 (승인이 곧 출고)
    await switchAccount(page, 'HQ_MANAGER')
    await openSalesOrder(page, '발주 요청', orderNumber)
    await actionButton(page, '승인').click()
    const approve = page.getByRole('dialog', { name: `발주 요청 승인 ${orderNumber}` })
    await approve.getByRole('button', { name: '승인', exact: true }).click()
    // 비동기 서버는 접수(202) 후 재고를 반영하고, 상세가 자동으로 다시 조회해 완료를 알린다
    await expect(approve).toBeHidden()
    await expect(actionButton(page, '승인')).toBeHidden()
    await readOrderNumber(page, /승인 완료, 출고 창고 재고를 차감했습니다/, PROCESSING_TIMEOUT)

    // 출고 창고 재고 이력에 출고가 남는다
    await goMenu(page, '재고 이력')
    const outbound = page.getByRole('row').filter({ hasText: orderNumber }).first()
    await expect(outbound).toContainText('출고')
    await expect(outbound).toContainText(`−${QUANTITY}`)

    // 지점 매니저: 도착 확인
    await switchAccount(page, 'BRANCH_MANAGER')
    await openSalesOrder(page, '내 지점 발주', orderNumber)
    await page.getByRole('main').getByRole('link', { name: '도착 확인' }).click()
    await expect(page.getByRole('heading', { level: 1, name: '도착 입고 확인' })).toBeVisible()
    await page.getByLabel(/메모/).fill('QA-03 포장 상태 양호')
    await page.getByRole('button', { name: '도착 확정' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: '도착 확정' }).click()
    // 도착 확정 후에는 상세로 가서 완료를 기다린다
    await expect(page.getByRole('heading', { level: 1, name: orderNumber })).toBeVisible()
    await readOrderNumber(page, /도착 확인을 완료했습니다/, PROCESSING_TIMEOUT)
    await goMenu(page, '내 지점 발주')
    await expect(page.getByRole('row').filter({ hasText: orderNumber })).toContainText('수령')

    // 지점 재고 이력에 입고가 남는다
    await goMenu(page, '재고 이력')
    const inbound = page.getByRole('row').filter({ hasText: orderNumber }).first()
    await expect(inbound).toContainText('입고')
    await expect(inbound).toContainText(`+${QUANTITY}`)
  })
})
