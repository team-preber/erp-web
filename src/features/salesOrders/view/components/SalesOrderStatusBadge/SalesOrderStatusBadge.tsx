import clsx from 'clsx'
import {
  SALES_ORDER_STATUS_LABEL,
  type SalesOrderStatus,
} from '@/features/salesOrders/model/salesOrder.constants'
import styles from './SalesOrderStatusBadge.module.css'

type SalesOrderStatusBadgeProps = {
  status: SalesOrderStatus
}

// 본사(SO-01) · 지점(SO-04) · 상세(SO-02) 공용. 글자는 한글 상태 이름
// 요청 주황, 승인 남색, 수령 초록, 거절 빨강, 취소 회색 취소선
export function SalesOrderStatusBadge({ status }: SalesOrderStatusBadgeProps) {
  return (
    <span className={clsx(styles.badge, styles[status])}>{SALES_ORDER_STATUS_LABEL[status]}</span>
  )
}
