import clsx from 'clsx'
import type { PurchaseOrderStatus } from '@/features/purchaseOrders/model/purchaseOrder.constants'
import styles from './PurchaseOrderStatusBadge.module.css'

type PurchaseOrderStatusBadgeProps = {
  status: PurchaseOrderStatus
}

// 영문 코드 그대로: DRAFT 점선, CONFIRMED 파랑, RECEIVED 초록, CANCELED 회색 취소선
export function PurchaseOrderStatusBadge({ status }: PurchaseOrderStatusBadgeProps) {
  return <span className={clsx(styles.badge, styles[status])}>{status}</span>
}
