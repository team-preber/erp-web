import clsx from 'clsx'
import {
  PURCHASE_ORDER_STATUS_LABEL,
  type PurchaseOrderStatus,
} from '@/features/purchaseOrders/model/purchaseOrder.constants'
import styles from './PurchaseOrderStatusBadge.module.css'

type PurchaseOrderStatusBadgeProps = {
  status: PurchaseOrderStatus
}

// 한글 상태 이름: 제출 점선, 승인 파랑, 입고 처리 중 초록 점선, 수령 초록, 취소 회색 취소선
export function PurchaseOrderStatusBadge({ status }: PurchaseOrderStatusBadgeProps) {
  return (
    <span className={clsx(styles.badge, styles[status])}>
      {PURCHASE_ORDER_STATUS_LABEL[status]}
    </span>
  )
}
