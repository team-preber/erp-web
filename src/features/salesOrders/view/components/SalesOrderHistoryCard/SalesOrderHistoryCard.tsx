import { SalesOrderStatusBadge } from '@/features/salesOrders/view/components/SalesOrderStatusBadge/SalesOrderStatusBadge'
import type { SalesOrderHistoryRow } from '@/features/salesOrders/viewmodel/useSalesOrderDetailViewModel'
import styles from './SalesOrderHistoryCard.module.css'

type SalesOrderHistoryCardProps = {
  rows: readonly SalesOrderHistoryRow[]
}

// 최신이 위. 반려 · 취소는 사유 아래에 메모 카드
export function SalesOrderHistoryCard({ rows }: SalesOrderHistoryCardProps) {
  return (
    <aside className={styles.card} aria-labelledby="so-detail-history">
      <div className={styles.cardHeader}>
        <h2 id="so-detail-history" className={styles.cardTitle}>
          변경 이력
        </h2>
        <span className={styles.cardMeta}>{rows.length}건</span>
      </div>
      <ol className={styles.list}>
        {rows.map((row) => (
          <li key={row.key} className={styles.item}>
            <span className={styles.head}>
              <SalesOrderStatusBadge status={row.status} />
              <span className={styles.cardMeta}>{row.atText}</span>
            </span>
            <span className={styles.by}>{row.byText}</span>
            {row.note && <span className={styles.note}>{row.note}</span>}
            {row.memo && <p className={styles.memo}>{row.memo}</p>}
          </li>
        ))}
      </ol>
    </aside>
  )
}
