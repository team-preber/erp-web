import clsx from 'clsx'
import { Link } from 'react-router'
import type { BranchOrderRow } from '@/features/dashboard/viewmodel/useBranchDashboardViewModel'
import { SalesOrderStatusBadge } from '@/features/salesOrders'
import { ErrorState } from '@/shared/ui'
import styles from './BranchOrderCard.module.css'

type BranchOrderCardProps = {
  activeCountText: string
  rows: readonly BranchOrderRow[]
  listHref: string
  // 요청번호로 연 상세의 '←'가 돌아올 곳 (라우터 state)
  linkState: unknown
  isLoading: boolean
  isError: boolean
  errorMessage: string
  onRetry: () => void
}

// 발주 현황 (요청 + 승인, 도착 희망일 빠른 순)
export function BranchOrderCard({
  activeCountText,
  rows,
  listHref,
  linkState,
  isLoading,
  isError,
  errorMessage,
  onRetry,
}: BranchOrderCardProps) {
  const renderBody = () => {
    if (isError) {
      return (
        <tr>
          <td colSpan={5}>
            <ErrorState message={errorMessage} onRetry={onRetry} />
          </td>
        </tr>
      )
    }
    if (isLoading) return null
    if (rows.length === 0) {
      return (
        <tr>
          <td colSpan={5} className={styles.empty}>
            진행 중인 발주가 없습니다
          </td>
        </tr>
      )
    }
    return rows.map((row) => (
      <tr key={row.id} className={styles.row}>
        <td className={clsx(styles.cell, styles.firstCell)}>
          <Link to={row.href} state={linkState} className={styles.orderNumber}>
            {row.orderNumber}
          </Link>
        </td>
        <td className={styles.cell}>
          <SalesOrderStatusBadge status={row.status} />
        </td>
        <td className={clsx(styles.cell, styles.alignRight)}>{row.lineCountText}</td>
        <td className={clsx(styles.cell, styles.alignRight)}>{row.totalQuantityText}</td>
        <td className={clsx(styles.cell, styles.alignRight, styles.dateCell, styles.lastCell)}>
          <span className={styles.twoLine}>
            <span>{row.desiredArrivalText}</span>
            <span className={clsx(styles.dday, row.isLate && styles.late)}>{row.ddayText}</span>
          </span>
        </td>
      </tr>
    ))
  }

  return (
    <section className={styles.card} aria-labelledby="branch-dashboard-orders">
      <div className={styles.cardHeader}>
        <h2 id="branch-dashboard-orders" className={styles.cardTitle}>
          발주 현황 <span className={styles.titleNote}>진행 중 {activeCountText}건</span>
        </h2>
        <Link to={listHref} className={styles.headerLink}>
          발주 목록 ›
        </Link>
      </div>

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={clsx(styles.th, styles.firstCell)}>
                요청번호
              </th>
              <th scope="col" className={clsx(styles.th, styles.colStatus)}>
                상태
              </th>
              <th scope="col" className={clsx(styles.th, styles.alignRight, styles.colCount)}>
                품목
              </th>
              <th scope="col" className={clsx(styles.th, styles.alignRight, styles.colCount)}>
                수량
              </th>
              <th
                scope="col"
                className={clsx(
                  styles.th,
                  styles.alignRight,
                  styles.colDate,
                  styles.dateCell,
                  styles.lastCell,
                )}
              >
                도착 희망일
              </th>
            </tr>
          </thead>
          <tbody>{renderBody()}</tbody>
        </table>
      </div>
    </section>
  )
}
