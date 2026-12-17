import clsx from 'clsx'
import type { SalesOrderLineRow } from '@/features/salesOrders/viewmodel/useSalesOrderDetailViewModel'
import styles from './SalesOrderLinesCard.module.css'

type SalesOrderLinesCardProps = {
  lineCountText: string
  lineRows: readonly SalesOrderLineRow[]
  requestMemoText: string
  isRequestMemoEmpty: boolean
  arrivalMemoText: string
  isArrivalMemoEmpty: boolean
  requestedTotalText: string
  approvedTotalText: string
}

export function SalesOrderLinesCard({
  lineCountText,
  lineRows,
  requestMemoText,
  isRequestMemoEmpty,
  arrivalMemoText,
  isArrivalMemoEmpty,
  requestedTotalText,
  approvedTotalText,
}: SalesOrderLinesCardProps) {
  return (
    <section className={styles.card} aria-labelledby="so-detail-lines">
      <div className={styles.cardHeader}>
        <h2 id="so-detail-lines" className={styles.cardTitle}>
          요청 품목
        </h2>
        <span className={styles.countBadge}>{lineCountText} 라인</span>
      </div>

      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col" className={styles.th}>
              부품
            </th>
            <th scope="col" className={clsx(styles.th, styles.colPriority)}>
              우선순위
            </th>
            <th scope="col" className={clsx(styles.th, styles.colUnit)}>
              단위
            </th>
            <th scope="col" className={clsx(styles.th, styles.colQuantity, styles.right)}>
              요청 수량
            </th>
            <th scope="col" className={clsx(styles.th, styles.colState)}>
              상태
            </th>
          </tr>
        </thead>
        <tbody>
          {lineRows.map((line) => (
            <tr key={line.key} className={styles.row}>
              <td className={styles.td}>
                <span className={styles.itemName}>{line.itemName}</span>
                <span className={styles.itemSku}>{line.itemSku}</span>
              </td>
              <td className={styles.td}>
                <span className={clsx(styles.priority, line.isUrgent && styles.urgent)}>
                  {line.isUrgent ? '긴급' : '일반'}
                </span>
              </td>
              <td className={styles.td}>
                <span className={styles.unit}>{line.unit}</span>
              </td>
              <td className={clsx(styles.td, styles.right, styles.bold)}>{line.quantityText}</td>
              <td className={styles.td}>
                <span className={clsx(styles.lineState, styles[line.status])}>
                  {line.stateText}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className={styles.memos}>
        <div className={styles.memoField}>
          <span className={styles.memoLabel}>요청 메모</span>
          <div
            className={clsx(styles.memoBox, isRequestMemoEmpty && styles.memoEmpty)}
            tabIndex={0}
            aria-label="요청 메모"
          >
            {requestMemoText}
          </div>
        </div>
        <div className={styles.memoField}>
          <span className={styles.memoLabel}>입고 메모</span>
          <div
            className={clsx(styles.memoBox, isArrivalMemoEmpty && styles.memoEmpty)}
            tabIndex={0}
            aria-label="입고 메모"
          >
            {arrivalMemoText}
          </div>
        </div>
      </div>

      <dl className={styles.totals}>
        <div className={styles.total}>
          <dt className={styles.totalLabel}>총 품목 수</dt>
          <dd className={styles.totalValue}>{lineCountText}종</dd>
        </div>
        <div className={styles.total}>
          <dt className={styles.totalLabel}>요청 합계</dt>
          <dd className={styles.totalValue}>{requestedTotalText}</dd>
        </div>
        <div className={styles.total}>
          <dt className={styles.totalLabel}>승인 합계</dt>
          <dd className={clsx(styles.totalValue, styles.primary)}>{approvedTotalText}</dd>
        </div>
      </dl>
    </section>
  )
}
