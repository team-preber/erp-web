import clsx from 'clsx'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { SalesOrderStatusBadge } from '@/features/salesOrders/view/components/SalesOrderStatusBadge/SalesOrderStatusBadge'
import { SalesOrderUrgentBadge } from '@/features/salesOrders/view/components/SalesOrderUrgentBadge/SalesOrderUrgentBadge'
import type { SalesOrderListRow } from '@/features/salesOrders/viewmodel/salesOrderListShared'
import styles from './SalesOrderTable.module.css'

type Column = {
  key: string
  label: string
  className?: string
}

// 디자인 SOListRow 기준 (본사 = 지점 열 있음, 지점 = 없음)
// 지점 열이 있으면 지점이, 없으면 요청자가 남는 폭을 쓰고 나머지는 고정 폭
function toColumns(showBranch: boolean, actionLabel: string): Column[] {
  return [
    { key: 'orderNumber', label: '요청번호', className: styles.colNumber },
    ...(showBranch ? [{ key: 'branch', label: '지점' }] : []),
    {
      key: 'requestedBy',
      label: '요청자',
      className: showBranch ? styles.colRequester : undefined,
    },
    { key: 'requestedAt', label: '요청일', className: styles.colDate },
    { key: 'desiredArrival', label: '도착 희망일', className: styles.colArrival },
    { key: 'lineCount', label: '품목', className: clsx(styles.colLines, styles.numeric) },
    { key: 'status', label: '상태', className: styles.colStatus },
    { key: 'action', label: actionLabel, className: clsx(styles.colAction, styles.center) },
  ]
}

const SKELETON_ROW_COUNT = 10

type SalesOrderTableProps = {
  rows: readonly SalesOrderListRow[]
  isLoading: boolean
  // 본사 목록: 지점 열을 보이고, 마지막 열은 '검토'
  showBranch?: boolean
  actionLabel?: string
}

// 발주 요청 목록 표 (본사 목록, 지점 목록 공용)
export function SalesOrderTable({
  rows,
  isLoading,
  showBranch = false,
  actionLabel = '상세',
}: SalesOrderTableProps) {
  const columns = toColumns(showBranch, actionLabel)

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          {columns.map((column) => (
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
                <td colSpan={columns.length} className={styles.td}>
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
                {showBranch && (
                  <td className={styles.td}>
                    <span className={styles.ellipsis} title={row.branchName}>
                      {row.branchName}
                    </span>
                  </td>
                )}
                <td className={styles.td}>
                  <span className={styles.inline}>
                    <span
                      className={clsx(styles.ellipsis, showBranch && styles.subText)}
                      title={row.requestedByName}
                    >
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
                    title={actionLabel}
                    aria-label={`${row.orderNumber} ${actionLabel}`}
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
