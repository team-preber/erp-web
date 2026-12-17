import clsx from 'clsx'
import type { SalesOrderStatus } from '@/features/salesOrders/model/salesOrder.constants'
import styles from './SalesOrderStatusBadge.module.css'

type SalesOrderStatusBadgeProps = {
  status: SalesOrderStatus
}

// 본사(SO-01) · 지점(SO-04) · 상세(SO-02) 공용. 글자는 영문 코드 그대로
// REQUESTED 주황, APPROVED 남색, RECEIVED 초록, REJECTED 빨강, CANCELED 회색 취소선
export function SalesOrderStatusBadge({ status }: SalesOrderStatusBadgeProps) {
  return <span className={clsx(styles.badge, styles[status])}>{status}</span>
}
