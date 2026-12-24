import { expect, test } from '@playwright/test'
import { authFile, type AccountKey } from '../fixtures/accounts'

// 화면별 코드 분할(pageLoaders) 안전망: 역할별로 메뉴 화면이 모두 뜨고, 권한 없는 화면은 403인지
const MENU_SCREENS: Record<AccountKey, [path: string, title: string][]> = {
  ADMIN: [
    ['/dashboard', '본사 대시보드'],
    ['/users', '사용자 목록'],
    ['/items', '부품 마스터'],
    ['/sales-orders', '발주 요청'],
  ],
  HQ_MANAGER: [
    ['/dashboard', '본사 대시보드'],
    ['/items', '부품 마스터'],
    ['/warehouses', '창고 관리'],
    ['/inventory', '재고 조회'],
    ['/inventory/movements', '재고 이력'],
    ['/purchase-orders', '구매 주문'],
    ['/purchase-orders/new', '구매 주문 등록'],
    ['/vendors', '공급사 관리'],
    ['/sales-orders', '발주 요청'],
    ['/my', '마이페이지'],
  ],
  HQ_STAFF: [
    ['/dashboard', '본사 대시보드'],
    ['/purchase-orders', '구매 주문'],
    ['/sales-orders', '발주 요청'],
  ],
  BRANCH_MANAGER: [
    ['/dashboard', '지점 대시보드'],
    ['/inventory', '재고 조회'],
    ['/inventory/movements', '재고 이력'],
    ['/branch-orders', '내 지점 발주 요청'],
    ['/branch-orders/new', '발주 요청 등록'],
    ['/field-outbound', '현장 출고 등록'],
    ['/items', '부품 마스터'],
  ],
  BRANCH_STAFF: [
    ['/dashboard', '지점 대시보드'],
    ['/branch-orders', '내 지점 발주 요청'],
    ['/field-outbound', '현장 출고 등록'],
  ],
}

const FORBIDDEN_SCREENS: [account: AccountKey, path: string][] = [
  ['BRANCH_MANAGER', '/purchase-orders'],
  ['BRANCH_STAFF', '/users'],
  ['HQ_STAFF', '/users'],
]

for (const [account, screens] of Object.entries(MENU_SCREENS) as [
  AccountKey,
  [string, string][],
][]) {
  test.describe(`TC-RB-03 ${account} 메뉴 화면`, () => {
    test.use({ storageState: authFile(account) })

    for (const [path, title] of screens) {
      test(`${path} 화면이 열린다`, async ({ page }) => {
        await page.goto(path)
        await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
      })
    }
  })
}

for (const [account, path] of FORBIDDEN_SCREENS) {
  test.describe(`TC-RB-01 ${account} 권한 없는 화면`, () => {
    test.use({ storageState: authFile(account) })

    test(`${path}에 들어가면 권한 없음 화면이 보인다`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByText('이 화면을 볼 수 있는 권한이 없습니다')).toBeVisible()
    })
  })
}
