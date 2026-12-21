import clsx from 'clsx'
import { Link } from 'react-router'
import type { FieldOutboundPeriod } from '@/features/dashboard/model/dashboard.constants'
import type {
  FieldOutboundRow,
  FieldOutboundTab,
} from '@/features/dashboard/viewmodel/useBranchDashboardViewModel'
import { Badge, ErrorState } from '@/shared/ui'
import styles from './FieldOutboundCard.module.css'

type FieldOutboundCardProps = {
  tabs: readonly FieldOutboundTab[]
  rows: readonly FieldOutboundRow[]
  isAmountVisible: boolean
  historyHref: string
  isLoading: boolean
  isError: boolean
  errorMessage: string
  onPeriodChange: (period: FieldOutboundPeriod) => void
  onRetry: () => void
}

// 출고 내역 (현장 출고 기록, 조회 전용). 금액 열은 볼 수 있는 역할만
export function FieldOutboundCard({
  tabs,
  rows,
  isAmountVisible,
  historyHref,
  isLoading,
  isError,
  errorMessage,
  onPeriodChange,
  onRetry,
}: FieldOutboundCardProps) {
  const gridClass = clsx(styles.grid, isAmountVisible && styles.withAmount)

  const renderBody = () => {
    if (isError) return <ErrorState message={errorMessage} onRetry={onRetry} />
    if (isLoading) return null
    if (rows.length === 0) return <p className={styles.empty}>출고 내역이 없습니다</p>
    return rows.map((row) => (
      <div key={row.id} role="row" className={clsx(gridClass, styles.row)}>
        <span role="cell" className={styles.twoLine}>
          <span className={styles.date}>{row.dateText}</span>
          <span className={styles.sub}>{row.timeText}</span>
        </span>
        <span role="cell" className={styles.twoLine}>
          <span className={styles.itemName} title={row.itemName}>
            {row.itemName}
          </span>
          <span className={styles.sub}>{row.itemSku}</span>
        </span>
        <span role="cell" className={styles.quantity}>
          −{row.quantityText} <span className={styles.unit}>{row.unit}</span>
        </span>
        <span role="cell" title={row.memo || undefined}>
          <Badge tone={row.reasonTone}>{row.reasonLabel}</Badge>
        </span>
        <span role="cell" className={clsx(styles.workOrder, styles.ellipsis)}>
          {row.workOrderNumber}
        </span>
        <span role="cell" className={styles.twoLine}>
          <span className={styles.actorName}>{row.actorName}</span>
          <span className={styles.sub}>{row.actorEmployeeNumber}</span>
        </span>
        {isAmountVisible && (
          <span role="cell" className={styles.amount}>
            {row.amountText}
          </span>
        )}
      </div>
    ))
  }

  return (
    <section className={styles.card} aria-labelledby="branch-dashboard-outbound">
      <div className={styles.cardHeader}>
        <h2 id="branch-dashboard-outbound" className={styles.cardTitle}>
          출고 내역
        </h2>
        <div role="tablist" aria-label="기간" className={styles.tabs}>
          {tabs.map((tab) => (
            <button
              key={tab.period}
              type="button"
              role="tab"
              aria-selected={tab.isSelected}
              className={clsx(styles.tab, tab.isSelected && styles.tabSelected)}
              onClick={() => onPeriodChange(tab.period)}
            >
              {tab.label} <span className={styles.tabCount}>{tab.countText}</span>
            </button>
          ))}
        </div>
        <Link to={historyHref} className={styles.headerLink}>
          전체 이력 ›
        </Link>
      </div>

      <div role="table" aria-labelledby="branch-dashboard-outbound" className={styles.table}>
        <div role="row" className={clsx(gridClass, styles.head)}>
          <span role="columnheader">출고 일자</span>
          <span role="columnheader">부품</span>
          <span role="columnheader" className={styles.alignRight}>
            수량
          </span>
          <span role="columnheader">사용 사유</span>
          <span role="columnheader">작업번호</span>
          <span role="columnheader">처리자</span>
          {isAmountVisible && (
            <span role="columnheader" className={styles.alignRight}>
              금액
            </span>
          )}
        </div>
        <div className={styles.body}>{renderBody()}</div>
      </div>
    </section>
  )
}
