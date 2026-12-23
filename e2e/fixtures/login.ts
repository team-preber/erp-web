import { expect, type Page } from '@playwright/test'
import { ACCOUNTS, PASSWORD, type AccountKey } from './accounts'

// 로그인 화면에서 소속, 사번, 비밀번호를 넣고 로그인한다
// 로그인 자체를 검증하는 테스트와 auth.setup.ts에서 쓴다. 나머지 테스트는 저장된 로그인 상태를 쓴다
export async function login(page: Page, account: AccountKey) {
  const { employeeNumber, affiliation } = ACCOUNTS[account]
  await page.goto('/login')
  await page.getByRole('radio', { name: affiliation }).click()
  await page.getByLabel('사번').fill(employeeNumber)
  await page.getByRole('textbox', { name: '비밀번호' }).fill(PASSWORD)
  await page.getByRole('button', { name: '로그인' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}
