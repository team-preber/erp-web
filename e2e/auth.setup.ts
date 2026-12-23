import { test as setup } from '@playwright/test'
import { ACCOUNTS, authFile, type AccountKey } from './fixtures/accounts'
import { login } from './fixtures/login'

// 역할마다 한 번 로그인해 상태를 저장한다. 테스트는 test.use({ storageState })로 이어서 쓴다
// 목 모드는 localStorage의 목 세션, 실서버는 refresh 쿠키가 저장된다
for (const account of Object.keys(ACCOUNTS) as AccountKey[]) {
  setup(`${account} 로그인`, async ({ page }) => {
    await login(page, account)
    await page.context().storageState({ path: authFile(account) })
  })
}
