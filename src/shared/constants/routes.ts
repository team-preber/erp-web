// 메뉴 · 라우터 · 화면 이동이 같은 경로를 쓰도록 한 곳에 모은다
// 상세 경로는 함수로 만들고, 라우터에서는 ':soNo' 같은 파라미터 이름을 넣어 패턴으로 쓴다
export const ROUTES = {
  login: '/login',
  changePassword: '/change-password',
  myPage: '/my',

  dashboard: '/dashboard',

  users: '/users',
  userDetail: (userId: string) => `/users/${userId}`,

  items: '/items',
  warehouses: '/warehouses',

  inventory: '/inventory',
  inventoryMovements: '/inventory/movements',

  purchaseOrders: '/purchase-orders',
  poCreate: '/purchase-orders/new',
  poDetail: (poNo: string) => `/purchase-orders/${poNo}`,
  vendors: '/vendors',
  vendorDetail: (vendorId: string) => `/vendors/${vendorId}`,

  salesOrders: '/sales-orders',
  soDetail: (soNo: string) => `/sales-orders/${soNo}`,
  soShip: (soNo: string) => `/sales-orders/${soNo}/ship`,

  branchOrders: '/branch-orders',
  branchOrderCreate: '/branch-orders/new',
  branchOrderDetail: (soNo: string) => `/branch-orders/${soNo}`,
  branchOrderReceive: (soNo: string) => `/branch-orders/${soNo}/receive`,
  fieldOutbound: '/field-outbound',

  notifications: '/notifications',
  salesReport: '/sales-report',
} as const
