import { createBrowserRouter } from 'react-router'
import { GuestOnly } from '@/app/guards/GuestOnly/GuestOnly'
import { RequireAuth } from '@/app/guards/RequireAuth/RequireAuth'
import { RoleGuard } from '@/app/guards/RoleGuard/RoleGuard'
import { RoleHomeRedirect } from '@/app/guards/RoleHomeRedirect/RoleHomeRedirect'
import { AppLayout } from '@/app/layouts/AppLayout/AppLayout'
import { ErrorPage } from '@/app/pages/ErrorPage/ErrorPage'
import { NotFoundPage } from '@/app/pages/NotFoundPage/NotFoundPage'
import { PlaceholderPage } from '@/app/pages/PlaceholderPage/PlaceholderPage'
import type { RouteHandle } from '@/app/routeHandle'
import { BRANCH_ROLES, PERMISSIONS } from '@/shared/auth/permissions'
import { ROUTES } from '@/shared/constants/routes'
import { ChangePasswordPage, LoginPage, MyPage } from '@/features/auth'
import { ItemListPage } from '@/features/items'
import {
  PurchaseOrderCreatePage,
  PurchaseOrderDetailPage,
  PurchaseOrderListPage,
} from '@/features/purchaseOrders'
import { StockListPage, StockMovementListPage } from '@/features/stocks'
import { VendorDetailPage, VendorListPage } from '@/features/vendors'
import { WarehouseListPage } from '@/features/warehouses'
import { UserDetailPage, UserListPage } from '@/features/users'
import {
  BranchSalesOrderCreatePage,
  BranchSalesOrderListPage,
  BranchSalesOrderReceivePage,
  SalesOrderDetailPage,
  SalesOrderListPage,
} from '@/features/salesOrders'

// handle.roles를 생략한 화면은 로그인한 모든 역할이 볼 수 있다 (부품 · 창고 · 재고 조회 등)
// 화면을 구현하면 element의 PlaceholderPage를 해당 도메인의 Page로 바꾼다
export const router = createBrowserRouter(
  [
    {
      path: '/',
      errorElement: <ErrorPage />,
      children: [
        {
          // 이미 로그인한 사용자(다른 탭 로그인 포함)는 로그인 화면 대신 원래 가려던 곳으로
          element: <GuestOnly />,
          children: [
            {
              path: ROUTES.login,
              handle: { screenId: 'AU-01', title: '로그인' } satisfies RouteHandle,
              element: <LoginPage />,
            },
          ],
        },
        {
          element: <RequireAuth />,
          children: [
            {
              path: ROUTES.changePassword,
              handle: { screenId: 'AU-02', title: '비밀번호 변경' } satisfies RouteHandle,
              element: <ChangePasswordPage />,
            },
            {
              element: <AppLayout />,
              children: [
                {
                  element: <RoleGuard />,
                  // 화면 안에서 난 오류는 헤더 · 사이드바를 유지한 채 본문에만 표시한다
                  errorElement: <ErrorPage />,
                  children: [
                    { index: true, element: <RoleHomeRedirect /> },
                    {
                      path: ROUTES.dashboard,
                      handle: { screenId: 'DA', title: '대시보드' } satisfies RouteHandle,
                      element: <PlaceholderPage />,
                    },
                    {
                      path: ROUTES.myPage,
                      handle: { screenId: 'MY-01', title: '내 정보' } satisfies RouteHandle,
                      element: <MyPage />,
                    },

                    // users
                    {
                      path: ROUTES.users,
                      handle: {
                        screenId: 'US-01',
                        title: '사용자 관리',
                        roles: PERMISSIONS['user.manage'],
                      } satisfies RouteHandle,
                      element: <UserListPage />,
                    },
                    {
                      path: ROUTES.userDetail(':userId'),
                      handle: {
                        screenId: 'US-03',
                        title: '사용자 상세',
                        roles: PERMISSIONS['user.manage'],
                      } satisfies RouteHandle,
                      element: <UserDetailPage />,
                    },

                    // items · warehouses · inventory
                    {
                      path: ROUTES.items,
                      handle: { screenId: 'IM-01', title: '부품 마스터' } satisfies RouteHandle,
                      element: <ItemListPage />,
                    },
                    {
                      path: ROUTES.warehouses,
                      handle: { screenId: 'WH-01', title: '창고 관리' } satisfies RouteHandle,
                      element: <WarehouseListPage />,
                    },
                    {
                      path: ROUTES.inventory,
                      handle: { screenId: 'IV-01', title: '재고 조회' } satisfies RouteHandle,
                      element: <StockListPage />,
                    },
                    {
                      path: ROUTES.inventoryMovements,
                      handle: { screenId: 'IV-03', title: '재고 이력' } satisfies RouteHandle,
                      element: <StockMovementListPage />,
                    },

                    // purchase-orders · vendors
                    {
                      path: ROUTES.purchaseOrders,
                      handle: {
                        screenId: 'PO-01',
                        title: '구매 주문',
                        roles: PERMISSIONS['po.view'],
                      } satisfies RouteHandle,
                      element: <PurchaseOrderListPage />,
                    },
                    {
                      path: ROUTES.poCreate,
                      handle: {
                        screenId: 'PO-02',
                        title: '구매 주문 등록',
                        roles: PERMISSIONS['po.create'],
                      } satisfies RouteHandle,
                      element: <PurchaseOrderCreatePage />,
                    },
                    {
                      path: ROUTES.poDetail(':purchaseOrderId'),
                      handle: {
                        screenId: 'PO-03',
                        title: '구매 주문 상세',
                        roles: PERMISSIONS['po.view'],
                      } satisfies RouteHandle,
                      element: <PurchaseOrderDetailPage />,
                    },
                    {
                      path: ROUTES.vendors,
                      handle: {
                        screenId: 'PO-04',
                        title: '공급사 관리',
                        roles: PERMISSIONS['vendor.manage'],
                      } satisfies RouteHandle,
                      element: <VendorListPage />,
                    },
                    {
                      path: ROUTES.vendorDetail(':vendorId'),
                      handle: {
                        screenId: 'PO-05',
                        title: '공급사 상세',
                        roles: PERMISSIONS['vendor.manage'],
                      } satisfies RouteHandle,
                      element: <VendorDetailPage />,
                    },

                    // sales-orders (본사)
                    {
                      path: ROUTES.salesOrders,
                      handle: {
                        screenId: 'SO-01',
                        title: '발주 요청',
                        roles: PERMISSIONS['so.view'],
                      } satisfies RouteHandle,
                      element: <SalesOrderListPage />,
                    },
                    {
                      path: ROUTES.soDetail(':salesOrderId'),
                      handle: {
                        screenId: 'SO-02',
                        title: '발주 상세',
                        roles: PERMISSIONS['so.view'],
                      } satisfies RouteHandle,
                      element: <SalesOrderDetailPage />,
                    },

                    // sales-orders (지점)
                    {
                      path: ROUTES.branchOrders,
                      handle: {
                        screenId: 'SO-04',
                        title: '내 지점 발주',
                        roles: BRANCH_ROLES,
                      } satisfies RouteHandle,
                      element: <BranchSalesOrderListPage />,
                    },
                    {
                      path: ROUTES.branchOrderCreate,
                      handle: {
                        screenId: 'SO-05',
                        title: '발주 요청 등록',
                        roles: PERMISSIONS['branchOrder.create'],
                      } satisfies RouteHandle,
                      element: <BranchSalesOrderCreatePage />,
                    },
                    {
                      path: ROUTES.branchOrderDetail(':salesOrderId'),
                      handle: {
                        screenId: 'SO-02',
                        title: '발주 상세',
                        roles: BRANCH_ROLES,
                      } satisfies RouteHandle,
                      element: <SalesOrderDetailPage />,
                    },
                    {
                      path: ROUTES.branchOrderReceive(':salesOrderId'),
                      handle: {
                        screenId: 'SO-06',
                        title: '입고 확인',
                        roles: PERMISSIONS['branchOrder.receive'],
                      } satisfies RouteHandle,
                      element: <BranchSalesOrderReceivePage />,
                    },
                    {
                      path: ROUTES.fieldOutbound,
                      handle: {
                        screenId: 'SO-07',
                        title: '현장 출고',
                        roles: BRANCH_ROLES,
                      } satisfies RouteHandle,
                      element: <PlaceholderPage />,
                    },

                    // notifications · sales-report
                    {
                      path: ROUTES.notifications,
                      handle: { screenId: 'NT-01', title: '알림' } satisfies RouteHandle,
                      element: <PlaceholderPage />,
                    },
                    {
                      path: ROUTES.salesReport,
                      handle: {
                        screenId: 'RP-01',
                        title: '지점 매출',
                        roles: PERMISSIONS['salesReport.view'],
                      } satisfies RouteHandle,
                      element: <PlaceholderPage />,
                    },

                    {
                      path: '*',
                      handle: { screenId: '404', title: '페이지 없음' } satisfies RouteHandle,
                      element: <NotFoundPage />,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
)
