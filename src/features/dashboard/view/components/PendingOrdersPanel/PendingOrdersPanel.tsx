import clsx from 'clsx'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { PendingOrderType } from '@/features/dashboard/model/dashboard.types'
import type { PendingRow, PendingTab } from '@/features/dashboard/viewmodel/useHqDashboardViewModel'
import type { BackToState } from '@/shared/lib/navigation/backTo'
import { LIST_PAGE_SIZE_OPTIONS } from '@/shared/constants/pagination'
import { ErrorState, Pagination, Select } from '@/shared/ui'
import styles from './PendingOrdersPanel.module.css'

type PendingOrdersPanelProps = {
  tabs: readonly PendingTab[]
  onSelectTab: (type: PendingOrderType) => void
  rows: readonly PendingRow[]
  linkState: BackToState
  dateLabel: string
  badgeLabel: string
  emptyText: string
  allHref: string
  // 현재 페이지 (1부터)
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  pageSize: number
  onPageSizeChange: (size: number) => void
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}

// 처리 대기 발주 (승인 대기, 도착 지연). 오래 기다린 순
export function PendingOrdersPanel({
  tabs,
  onSelectTab,
  rows,
  linkState,
  dateLabel,
  badgeLabel,
  emptyText,
  allHref,
  page,
  totalPages,
  onPageChange,
  pageSize,
  onPageSizeChange,
  isLoading,
  isError,
  onRetry,
}: PendingOrdersPanelProps) {
  return (
    <section className={styles.panel} aria-labelledby="dashboard-pending">
      <div className={styles.header}>
        <h2 id="dashboard-pending" className={styles.title}>
          처리 대기
        </h2>
        <div role="tablist" aria-label="처리 대기 종류" className={styles.tabs}>
          {tabs.map((tab) => (
            <button
              key={tab.type}
              type="button"
              role="tab"
              aria-selected={tab.isSelected}
              className={clsx(styles.tab, tab.isSelected && styles.tabSelected)}
              onClick={() => onSelectTab(tab.type)}
            >
              {tab.label} <span className={styles.tabCount}>{tab.countText}</span>
            </button>
          ))}
        </div>
        <Link to={allHref} className={styles.allLink}>
          전체 보기
          <ChevronRight className={styles.allIcon} aria-hidden />
        </Link>
      </div>

      {isError ? (
        <div className={styles.body}>
          <ErrorState message="처리 대기 목록을 불러오지 못했습니다." onRetry={onRetry} />
        </div>
      ) : (
        // 페이지나 건수를 바꾸면 스크롤을 맨 위로 되돌린다
        <div key={`${page}-${pageSize}`} className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col" className={styles.colNumber}>
                  발주번호
                </th>
                <th scope="col">요청 지점</th>
                <th scope="col" className={styles.colDate}>
                  {dateLabel}
                </th>
                <th scope="col" className={styles.colBadge}>
                  {badgeLabel}
                </th>
              </tr>
            </thead>
            <tbody aria-busy={isLoading}>
              {!isLoading && rows.length === 0 && (
                <tr>
                  <td colSpan={4} className={styles.empty}>
                    {emptyText}
                  </td>
                </tr>
              )}
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className={styles.colNumber}>
                    <Link to={row.href} state={linkState} className={styles.orderNumber}>
                      {row.orderNumber}
                    </Link>
                  </td>
                  <td className={styles.ellipsis}>{row.branchName}</td>
                  <td className={styles.colDate}>{row.dateText}</td>
                  <td className={styles.colBadge}>
                    <span className={styles.badgeCell}>
                      <span className={clsx(styles.badge, styles[row.badgeTone])}>
                        {row.badgeText}
                      </span>
                      {row.canApprove && (
                        <Link
                          to={row.href}
                          state={linkState}
                          className={styles.approve}
                          title="발주 상세에서 승인합니다"
                        >
                          승인
                        </Link>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className={styles.footer}>
        <span className={styles.pageSizeLabel}>페이지당</span>
        <Select
          aria-label="페이지당 개수"
          className={styles.pageSize}
          options={LIST_PAGE_SIZE_OPTIONS}
          value={String(pageSize)}
          onValueChange={(value) => onPageSizeChange(Number(value))}
        />
        {!isError && totalPages > 0 && (
          <Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
        )}
      </div>
    </section>
  )
}
