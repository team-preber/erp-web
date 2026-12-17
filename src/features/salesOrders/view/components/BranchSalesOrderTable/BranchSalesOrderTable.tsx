import clsx from 'clsx'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { SalesOrderStatusBadge } from '@/features/salesOrders/view/components/SalesOrderStatusBadge/SalesOrderStatusBadge'
import { SalesOrderUrgentBadge } from '@/features/salesOrders/view/components/SalesOrderUrgentBadge/SalesOrderUrgentBadge'
import type { BranchSalesOrderRow } from '@/features/salesOrders/viewmodel/useBranchSalesOrderListViewModel'
import styles from './BranchSalesOrderTable.module.css'

type Column = {
  key: string
  label: string
  className?: string
}

// 디자인 SOListRow(지점 = 지점 열 없음) 기준. 요청자만 남는 폭을 쓰고 나머지는 고정 폭
const COLUMNS: readonly Column[] = [
  { key: 'orderNumber', label: '요청번호', className: styles.colNumber },
  { key: 'requestedBy', label: '요청자' },
  { key: 'requestedAt', label: '요청일', className: styles.colDate },
  { key: 'desiredArrival', label: '도착 희망일', className: styles.colArrival },
  { key: 'lineCount', label: '품목', className: clsx(styles.colLines, styles.numeric) },
  { key: 'status', label: '상태', className: styles.colStatus },
  { key: 'action', label: '상세', className: clsx(styles.colAction, styles.center) },
]

const SKELETON_ROW_COUNT = 10

type BranchSalesOrderTableProps = {
  rows: readonly BranchSalesOrderRow[]
  isLoading: boolean
}

export function BranchSalesOrderTable({ rows, isLoading }: BranchSalesOrderTableProps) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          {COLUMNS.map((column) => (
            <th key={column.key} scope="col" className={clsx(styles.th, column.className)}>
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {isLoading
          ? Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
              <tr key={`skeleton-${index}`} className={styles.row} aria-hidden>
                <td colSpan={COLUMNS.length} className={styles.td}>
                  <span className={styles.skeleton} />
                </td>
              </tr>
            ))
          : rows.map((row) => (
              <tr
                key={row.id}
                className={clsx(
                  styles.row,
                  row.isAwaitingArrival && styles.awaiting,
                  row.isMuted && styles.muted,
                )}
              >
                <td className={styles.td}>
                  <span className={styles.inline}>
                    <Link to={row.href} className={styles.orderNumber}>
                      {row.orderNumber}
                    </Link>
                    {row.isUrgent && <SalesOrderUrgentBadge />}
                  </span>
                </td>
                <td className={styles.td}>
                  <span className={styles.inline}>
                    <span className={styles.ellipsis} title={row.requestedByName}>
                      {row.requestedByName}
                    </span>
                    {row.isMine && (
                      <span className={styles.mine} title="본인이 작성한 요청">
                        내 요청
                      </span>
                    )}
                  </span>
                </td>
                <td className={clsx(styles.td, styles.nowrap)}>{row.requestedText}</td>
                <td className={styles.td}>
                  <span className={styles.inline}>
                    <span className={styles.nowrap}>{row.desiredArrivalText}</span>
                    {row.overdueText && <span className={styles.late}>{row.overdueText}</span>}
                  </span>
                </td>
                <td className={clsx(styles.td, styles.numeric)}>{row.lineCountText}</td>
                <td className={styles.td}>
                  <SalesOrderStatusBadge status={row.status} />
                </td>
                <td className={clsx(styles.td, styles.center)}>
                  <Link
                    to={row.href}
                    className={styles.action}
                    title="상세"
                    aria-label={`${row.orderNumber} 상세`}
                  >
                    <ChevronRight className={styles.actionIcon} aria-hidden />
                  </Link>
                </td>
              </tr>
            ))}
      </tbody>
    </table>
  )
}
