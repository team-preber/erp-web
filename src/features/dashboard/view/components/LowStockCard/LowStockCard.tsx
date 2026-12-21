import clsx from 'clsx'
import { Link } from 'react-router'
import type { LowStockRow } from '@/features/dashboard/viewmodel/useBranchDashboardViewModel'
import { Button, ErrorState } from '@/shared/ui'
import styles from './LowStockCard.module.css'

type LowStockCardProps = {
  rows: readonly LowStockRow[]
  selectedCount: number
  isAllSelected: boolean
  // false면 '발주 요청' 버튼과 체크박스를 그리지 않는다 (권한 없음)
  canCreateOrder: boolean
  canRequestOrder: boolean
  stockListHref: string
  isLoading: boolean
  isError: boolean
  errorMessage: string
  onToggle: (stockId: number) => void
  onToggleAll: () => void
  onRequestOrder: () => void
  onRetry: () => void
}

// 부족 재고 (현재고 < 안전재고, 무재고 포함). 고른 부품으로 발주 요청 등록 화면을 연다
export function LowStockCard({
  rows,
  selectedCount,
  isAllSelected,
  canCreateOrder,
  canRequestOrder,
  stockListHref,
  isLoading,
  isError,
  errorMessage,
  onToggle,
  onToggleAll,
  onRequestOrder,
  onRetry,
}: LowStockCardProps) {
  const renderBody = () => {
    if (isError) {
      return (
        <tr>
          <td colSpan={4}>
            <ErrorState message={errorMessage} onRetry={onRetry} />
          </td>
        </tr>
      )
    }
    if (isLoading) return null
    if (rows.length === 0) {
      return (
        <tr>
          <td colSpan={4} className={styles.empty}>
            부족 재고가 없습니다
          </td>
        </tr>
      )
    }
    return rows.map((row) => (
      <tr key={row.stockId} className={styles.row}>
        <td className={styles.checkCell}>
          {canCreateOrder && (
            <input
              type="checkbox"
              className={styles.checkbox}
              aria-label={`${row.itemName} 선택`}
              checked={row.isSelected}
              onChange={() => onToggle(row.stockId)}
            />
          )}
        </td>
        <td className={styles.cell}>
          <span className={styles.twoLine}>
            <span className={styles.itemName}>{row.itemName}</span>
            <span className={styles.sub}>{row.itemSku}</span>
          </span>
        </td>
        <td className={clsx(styles.cell, styles.alignRight)}>
          <span className={clsx(styles.current, row.isOutOfStock && styles.outOfStock)}>
            {row.currentText}
          </span>{' '}
          <span className={styles.sub}>/ {row.safetyText}</span>
        </td>
        <td className={clsx(styles.cell, styles.alignRight, styles.lastCell)}>
          {row.weekOutboundText}
        </td>
      </tr>
    ))
  }

  return (
    <section className={styles.card} aria-labelledby="branch-dashboard-low">
      <div className={styles.cardHeader}>
        <h2 id="branch-dashboard-low" className={styles.cardTitle}>
          부족 재고
        </h2>
        {canCreateOrder && (
          <Button
            type="button"
            className={styles.requestButton}
            disabled={!canRequestOrder}
            onClick={onRequestOrder}
          >
            발주 요청 ({selectedCount})
          </Button>
        )}
      </div>

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={clsx(styles.th, styles.checkCell)}>
                {canCreateOrder && rows.length > 0 && (
                  <input
                    type="checkbox"
                    className={styles.checkbox}
                    aria-label="전체 선택"
                    checked={isAllSelected}
                    onChange={onToggleAll}
                  />
                )}
              </th>
              <th scope="col" className={styles.th}>
                부품
              </th>
              <th scope="col" className={clsx(styles.th, styles.alignRight, styles.colStock)}>
                현재 / 안전
              </th>
              <th
                scope="col"
                className={clsx(styles.th, styles.alignRight, styles.colWeek, styles.lastCell)}
              >
                7일 출고
              </th>
            </tr>
          </thead>
          <tbody>{renderBody()}</tbody>
        </table>
      </div>

      <div className={styles.footer}>
        <Link to={stockListHref} className={styles.footerLink}>
          재고 조회 ›
        </Link>
      </div>
    </section>
  )
}
