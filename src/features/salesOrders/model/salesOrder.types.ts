import type {
  CancelReason,
  RejectReason,
  SalesOrderAction,
  SalesOrderHistoryAction,
  SalesOrderStatus,
  Urgency,
} from '@/features/salesOrders/model/salesOrder.constants'
import type { Role } from '@/shared/auth/permissions'

// ── 서버 응답 ──

// SalesOrderSummary: API SO-01 목록 행 = SO-04~08 응답
export type SalesOrderSummaryDto = {
  id: number
  orderNumber: string
  status: SalesOrderStatus
  urgency: Urgency
  branchWarehouseId: number
  branchWarehouseName: string
  requestedByUserId: number
  requestedByName: string
  requestedAt: string
  desiredArrivalDate: string
  overdue: boolean
  overdueDays: number
  lineCount: number
  totalQuantity: number
  availableActions: SalesOrderAction[]
}

type SalesOrderLineDto = {
  lineNumber: number
  itemId: number
  itemSku: string
  itemName: string
  unit: string
  urgency: Urgency
  quantity: number
  unitPrice: number
  lineAmount: number
}

type SalesOrderHistoryDto = {
  action: SalesOrderHistoryAction
  previousStatus: SalesOrderStatus | null
  newStatus: SalesOrderStatus
  reasonCode: RejectReason | CancelReason | null
  memo: string | null
  actorUserId: number
  actorName: string
  actorRole: Role
  createdAt: string
}

// API SO-03 상세. 승인 · 도착 관련 필드는 그 단계 전이면 null
export type SalesOrderDetailDto = SalesOrderSummaryDto & {
  shippingWarehouseId: number
  shippingWarehouseName: string
  requestMemo: string | null
  approvedByUserId: number | null
  approvedByName: string | null
  approvedAt: string | null
  arrivalDate: string | null
  arrivalMemo: string | null
  receivedByUserId: number | null
  receivedByName: string | null
  receivedAt: string | null
  version: number
  lines: SalesOrderLineDto[]
  histories: SalesOrderHistoryDto[]
}

// API SO-02 KPI 카드 (도착 완료 · 반려 · 취소는 최근 30일)
export type SalesOrderOverviewDto = {
  activeCount: number
  requestedCount: number
  requestedUrgentCount: number
  approvedCount: number
  approvedOverdueCount: number
  overdueCount: number
  receivedCount: number
  rejectedOrCanceledCount: number
}

// ── 서버 요청 ──

// API SO-01. 지점 역할은 branchWarehouseId를 보내도 서버가 무시
// statuses는 배열 그대로 보낸다 (서버가 쉼표 · 반복 형식 둘 다 받음). page는 0부터
export type SalesOrderListRequest = {
  keyword?: string
  branchWarehouseId?: number
  statuses?: SalesOrderStatus[]
  from?: string
  to?: string
  overdue?: boolean
  sort: string
  page: number
  size: number
}

export type SalesOrderOverviewRequest = {
  branchWarehouseId?: number
}

// API SO-04. 요청 지점 창고는 서버가 토큰으로 정한다 (보내지 않음)
export type SalesOrderCreateRequest = {
  desiredArrivalDate: string
  requestMemo?: string
  lines: { itemId: number; quantity: number; urgency: Urgency }[]
}

// API SO-05 ~ 08. version은 상세(SO-03)에서 받은 값
export type SalesOrderApproveRequest = {
  version: number
}

export type SalesOrderRejectRequest = {
  version: number
  reasonCode: RejectReason
  memo?: string
}

export type SalesOrderCancelRequest = {
  version: number
  reasonCode: CancelReason
  memo?: string
}

export type SalesOrderReceiveRequest = {
  version: number
  arrivalDate: string
  arrivalMemo?: string
}

// ── 화면용. 서버 null은 Repository에서 정리 ('') ──

export type SalesOrderSummary = {
  id: number
  orderNumber: string
  status: SalesOrderStatus
  isUrgent: boolean
  branchWarehouseName: string
  // 로그인 사용자와 비교해 '내 요청' 표시
  requestedByUserId: number
  requestedByName: string
  requestedAt: string
  desiredArrivalDate: string
  isOverdue: boolean
  overdueDays: number
  lineCount: number
  totalQuantity: number
  // 버튼은 이 값으로 보여 준다 (서버 계산)
  actions: SalesOrderAction[]
}

export type SalesOrderLine = {
  lineNumber: number
  // 가용 재고 조회용 (본사 승인 화면)
  itemId: number
  itemSku: string
  itemName: string
  unit: string
  isUrgent: boolean
  quantity: number
  unitPrice: number
  lineAmount: number
}

export type SalesOrderHistory = {
  action: SalesOrderHistoryAction
  newStatus: SalesOrderStatus
  // 반려 · 취소만 있음. 라벨 표의 키로 쓰므로 ''로 바꾸지 않고 null로 둔다
  reasonCode: RejectReason | CancelReason | null
  // 반려 · 취소 메모 또는 도착 메모
  memo: string
  actorName: string
  actorRole: Role
  createdAt: string
}

export type SalesOrderDetail = SalesOrderSummary & {
  // 가용 재고 조회용 (본사 승인 화면)
  shippingWarehouseId: number
  shippingWarehouseName: string
  requestMemo: string
  approvedByName: string
  approvedAt: string
  arrivalDate: string
  arrivalMemo: string
  receivedByName: string
  receivedAt: string
  version: number
  lines: SalesOrderLine[]
  histories: SalesOrderHistory[]
}

export type SalesOrderOverview = SalesOrderOverviewDto

export type SalesOrderPage = {
  orders: SalesOrderSummary[]
  page: number
  totalElements: number
  totalPages: number
  hasNext: boolean
}

// SO-05 등록 화면에 미리 채울 부품 (DA-02 부족 재고 → '발주 요청'). 라우터 state로 넘긴다
export type BranchOrderPrefillItem = {
  itemId: number
  sku: string
  name: string
  unit: string
  currentQuantity: number
  safetyQuantity: number
}

export type BranchOrderCreateState = {
  prefillItems: BranchOrderPrefillItem[]
}
