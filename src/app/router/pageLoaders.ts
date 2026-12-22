// 화면마다 코드를 따로 받는다. import()로 부른 파일은 메인 파일에서 빠지고, 처음 부를 때 한 번만 받는다
// 도메인의 index.ts로 부르면 그 도메인의 모든 화면이 한 파일로 묶이므로 화면 파일을 직접 부른다
export const pageLoaders = {
  // 메뉴에서 바로 가는 화면. 미리 받는 순서이기도 하다
  dashboardPage: async () => {
    const { DashboardPage } = await import('@/app/pages/DashboardPage/DashboardPage')
    return { Component: DashboardPage }
  },
  itemListPage: async () => {
    const { ItemListPage } = await import('@/features/items/view/ItemListPage/ItemListPage')
    return { Component: ItemListPage }
  },
  stockListPage: async () => {
    const { StockListPage } = await import('@/features/stocks/view/StockListPage/StockListPage')
    return { Component: StockListPage }
  },
  stockMovementListPage: async () => {
    const { StockMovementListPage } =
      await import('@/features/stocks/view/StockMovementListPage/StockMovementListPage')
    return { Component: StockMovementListPage }
  },
  warehouseListPage: async () => {
    const { WarehouseListPage } =
      await import('@/features/warehouses/view/WarehouseListPage/WarehouseListPage')
    return { Component: WarehouseListPage }
  },
  purchaseOrderListPage: async () => {
    const { PurchaseOrderListPage } =
      await import('@/features/purchaseOrders/view/PurchaseOrderListPage/PurchaseOrderListPage')
    return { Component: PurchaseOrderListPage }
  },
  vendorListPage: async () => {
    const { VendorListPage } = await import('@/features/vendors/view/VendorListPage/VendorListPage')
    return { Component: VendorListPage }
  },
  salesOrderListPage: async () => {
    const { SalesOrderListPage } =
      await import('@/features/salesOrders/view/SalesOrderListPage/SalesOrderListPage')
    return { Component: SalesOrderListPage }
  },
  branchSalesOrderListPage: async () => {
    const { BranchSalesOrderListPage } =
      await import('@/features/salesOrders/view/BranchSalesOrderListPage/BranchSalesOrderListPage')
    return { Component: BranchSalesOrderListPage }
  },
  fieldOutboundPage: async () => {
    const { FieldOutboundPage } =
      await import('@/features/stocks/view/FieldOutboundPage/FieldOutboundPage')
    return { Component: FieldOutboundPage }
  },
  userListPage: async () => {
    const { UserListPage } = await import('@/features/users/view/UserListPage/UserListPage')
    return { Component: UserListPage }
  },

  // 상세 · 등록 화면
  salesOrderDetailPage: async () => {
    const { SalesOrderDetailPage } =
      await import('@/features/salesOrders/view/SalesOrderDetailPage/SalesOrderDetailPage')
    return { Component: SalesOrderDetailPage }
  },
  purchaseOrderDetailPage: async () => {
    const { PurchaseOrderDetailPage } =
      await import('@/features/purchaseOrders/view/PurchaseOrderDetailPage/PurchaseOrderDetailPage')
    return { Component: PurchaseOrderDetailPage }
  },
  purchaseOrderCreatePage: async () => {
    const { PurchaseOrderCreatePage } =
      await import('@/features/purchaseOrders/view/PurchaseOrderCreatePage/PurchaseOrderCreatePage')
    return { Component: PurchaseOrderCreatePage }
  },
  branchSalesOrderCreatePage: async () => {
    const { BranchSalesOrderCreatePage } =
      await import('@/features/salesOrders/view/BranchSalesOrderCreatePage/BranchSalesOrderCreatePage')
    return { Component: BranchSalesOrderCreatePage }
  },
  branchSalesOrderReceivePage: async () => {
    const { BranchSalesOrderReceivePage } =
      await import('@/features/salesOrders/view/BranchSalesOrderReceivePage/BranchSalesOrderReceivePage')
    return { Component: BranchSalesOrderReceivePage }
  },
  vendorDetailPage: async () => {
    const { VendorDetailPage } =
      await import('@/features/vendors/view/VendorDetailPage/VendorDetailPage')
    return { Component: VendorDetailPage }
  },
  userDetailPage: async () => {
    const { UserDetailPage } = await import('@/features/users/view/UserDetailPage/UserDetailPage')
    return { Component: UserDetailPage }
  },
}

// 메뉴를 눌렀을 때 기다리지 않도록 나머지 화면을 미리 받아 둔다
// 한꺼번에 받으면 지금 화면의 요청과 회선을 나눠 쓰게 되므로 하나씩 받는다
export async function preloadPages() {
  for (const load of Object.values(pageLoaders)) {
    // 미리 받기에 실패해도 메뉴를 누르면 다시 받는다
    await load().catch(() => {})
  }
}
