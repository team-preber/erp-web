import { expect, type Page } from '@playwright/test'
import { ACCOUNTS, type AccountKey } from './accounts'

// 로그인 화면이 열려 있을 때 소속, 사번, 비밀번호를 넣고 로그인한다
async function submitLogin(page: Page, account: AccountKey) {
  const { employeeNumber, password, affiliation } = ACCOUNTS[account]
  await page.getByRole('radio', { name: affiliation }).click()
  await page.getByLabel('사번').fill(employeeNumber)
  await page.getByRole('textbox', { name: '비밀번호' }).fill(password)
  await page.getByRole('button', { name: '로그인' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

// 로그인 화면을 새로 열어 로그인한다 (auth.setup.ts, 역할을 바꾸는 테스트의 첫 로그인)
export async function login(page: Page, account: AccountKey) {
  await page.goto('/login')
  await submitLogin(page, account)
}

// 새로고침 없이 로그아웃한 뒤 다른 역할로 로그인한다
// 목 서버는 새로고침하면 데이터가 처음으로 돌아가서, 한 흐름에서 역할을 바꿀 때는 이걸 쓴다
export async function switchAccount(page: Page, account: AccountKey) {
  await page.getByRole('button', { name: '로그아웃' }).click()
  await expect(page).toHaveURL(/\/login/)
  await submitLogin(page, account)
}
