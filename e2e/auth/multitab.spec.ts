import { expect, test, type Page } from '@playwright/test'
import { login } from '../fixtures/login'

// 같은 브라우저의 두 탭. context가 같아서 로그인 상태(쿠키, localStorage)를 같이 쓴다
async function openTwoTabs(tabA: Page) {
  await login(tabA, 'HQ_MANAGER')
  const tabB = await tabA.context().newPage()
  await tabB.goto('/inventory')
  await expect(tabB.getByRole('heading', { level: 1, name: '재고 조회' })).toBeVisible()
  return tabB
}

test('한 탭에서 로그아웃하면 다른 탭도 로그인 화면으로 간다', async ({ page: tabA }) => {
  const tabB = await openTwoTabs(tabA)

  await tabA.getByRole('button', { name: '로그아웃' }).click()

  await expect(tabB).toHaveURL(/\/login/)
  await expect(tabB.getByRole('button', { name: '로그인' })).toBeVisible()
})

test('한 탭에서 다른 계정으로 로그인하면 다른 탭도 그 계정으로 바뀐다', async ({ page: tabA }) => {
  const tabB = await openTwoTabs(tabA)

  await tabA.getByRole('button', { name: '로그아웃' }).click()
  // 로그아웃 요청이 끝나야 로그인 화면이 남는다
  await expect(tabA.getByRole('button', { name: '로그인' })).toBeVisible()
  await login(tabA, 'BRANCH_MANAGER')

  await expect(tabB.getByRole('heading', { level: 1, name: '지점 대시보드' })).toBeVisible()
  await expect(tabB.getByText('이상철').first()).toBeVisible()
  await expect(tabB.getByText('김영희')).toHaveCount(0)
})
