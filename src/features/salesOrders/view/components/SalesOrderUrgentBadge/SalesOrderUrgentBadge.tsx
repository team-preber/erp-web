import { CircleAlert } from 'lucide-react'
import styles from './SalesOrderUrgentBadge.module.css'

// 긴급 라인이 하나라도 있는 주문 (SO-01 · SO-04 · SO-02 공용)
export function SalesOrderUrgentBadge() {
  return (
    <span className={styles.badge} title="긴급 라인 포함">
      <CircleAlert className={styles.icon} aria-hidden />
      긴급
    </span>
  )
}
