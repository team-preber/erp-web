import clsx from 'clsx'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { StockToneBadge } from '@/features/stocks/view/components/StockToneBadge/StockToneBadge'
import {
  useStockDetailPanelViewModel,
  type WarehouseStockRow,
} from '@/features/stocks/viewmodel/useStockDetailPanelViewModel'
import { Button, ErrorState } from '@/shared/ui'
import styles from './StockDetailPanel.module.css'

const BRANCH_LIST_ID = 'stock-detail-branches'

type StockDetailPanelProps = {
  itemId: number | null
  // 재고 조정 버튼 (관리자,본사 매니저만)
  canAdjust: boolean
  onAdjust: () => void
}

// 창고별 재고 표 한 묶음
function WarehouseStockTable({
  rows,
  hasHeader,
}: {
  rows: readonly WarehouseStockRow[]
  hasHeader: boolean
}) {
  return (
    <table className={styles.stockTable}>
      <colgroup>
        <col />
        <col className={styles.colQuantity} />
        <col className={styles.colBar} />
        <col className={styles.colSafety} />
      </colgroup>
      {hasHeader && (
        <thead>
          <tr>
            <th scope="col" className={styles.stockTh}>
              창고
            </th>
            <th scope="col" className={clsx(styles.stockTh, styles.right)}>
              현재고
            </th>
            <th scope="col" className={styles.stockTh}>
              <span className={styles.srOnly}>비율</span>
            </th>
            <th scope="col" className={clsx(styles.stockTh, styles.right)}>
              안전
            </th>
          </tr>
        </thead>
      )}
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <td className={clsx(styles.stockTd, styles.ellipsis)} title={row.warehouseName}>
              {row.warehouseName}
            </td>
            <td
              className={clsx(
                styles.stockTd,
                styles.right,
                styles.stockQuantity,
                row.isShort && styles.short,
              )}
            >
              {row.quantityText}
            </td>
            <td className={styles.barCell}>
              <span className={styles.barTrack}>
                <span
                  className={clsx(styles.bar, row.isShort && styles.barShort)}
                  style={{ width: `${row.barPercent}%` }}
                />
              </span>
            </td>
            <td className={clsx(styles.stockTd, styles.right, styles.muted)}>{row.safetyText}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// 오른쪽 상세 패널. 목록의 검색/필터와 관계없이 권한 범위 전체 창고
export function StockDetailPanel({ itemId, canAdjust, onAdjust }: StockDetailPanelProps) {
  const vm = useStockDetailPanelViewModel(itemId)

  if (vm.isEmpty) {
    return (
      <aside className={styles.aside} aria-label="선택된 부품 상세">
        <p className={styles.placeholder}>
          부품을 선택하면
          <br />
          상세가 표시됩니다
        </p>
      </aside>
    )
  }

  if (vm.isError) {
    return (
      <aside className={styles.aside} aria-label="선택된 부품 상세">
        <ErrorState message={vm.errorMessage} onRetry={vm.retry} />
      </aside>
    )
  }

  if (vm.isLoading) {
    return (
      <aside className={styles.aside} aria-label="선택된 부품 상세" aria-busy>
        <div className={styles.body}>
          <span className={clsx(styles.skeleton, styles.skeletonTitle)} />
          <span className={styles.skeleton} />
          <span className={styles.skeleton} />
          <span className={styles.skeleton} />
        </div>
      </aside>
    )
  }

  return (
    <aside className={styles.aside} aria-label="선택된 부품 상세">
      <div className={styles.body}>
        <div className={styles.itemInfo}>
          <span className={styles.caption}>선택된 부품</span>
          <strong className={styles.itemName}>{vm.itemName}</strong>
          <div className={styles.tags}>
            <span className={styles.sku}>{vm.itemSku}</span>
            {vm.categoryText && <span className={styles.category}>{vm.categoryText}</span>}
            {vm.isItemInactive && <span className={styles.inactiveTag}>비활성 부품</span>}
          </div>
        </div>

        <div className={styles.totals}>
          <div className={styles.totalBox}>
            <span className={styles.caption}>총 현재고</span>
            <strong className={clsx(styles.totalValue, vm.isTotalShort && styles.short)}>
              {vm.totalText}
            </strong>
          </div>
          <div className={styles.totalBox}>
            <span className={styles.caption}>총 안전재고</span>
            <strong className={styles.totalValue}>{vm.totalSafetyText}</strong>
          </div>
        </div>

        {vm.isWarehouseSectionVisible && (
          <section>
            <div className={styles.sectionHead}>
              <h3 className={styles.sectionTitle}>창고별 재고</h3>
              {vm.hasBranchToggle && (
                <button
                  type="button"
                  className={styles.headToggle}
                  aria-expanded={vm.isBranchOpen}
                  aria-controls={BRANCH_LIST_ID}
                  aria-label={vm.isBranchOpen ? '지점 재고 접기' : '지점 재고 펼치기'}
                  onClick={vm.toggleBranch}
                >
                  지점 {vm.branchCount}곳
                  <ChevronRight
                    className={clsx(styles.chevron, vm.isBranchOpen && styles.chevronRight)}
                    aria-hidden
                  />
                </button>
              )}
            </div>
            {vm.hasWarehouses ? (
              <WarehouseStockTable rows={vm.warehouseRows} hasHeader />
            ) : (
              <p className={styles.emptyText}>재고가 있는 창고가 없습니다</p>
            )}
            {vm.isBranchOpen && (
              <div id={BRANCH_LIST_ID} className={styles.branchList}>
                <div className={styles.branchHead}>지점</div>
                <WarehouseStockTable rows={vm.branchRows} hasHeader={false} />
              </div>
            )}
            {vm.hasBranchToggle && (
              <button
                type="button"
                className={styles.footToggle}
                aria-expanded={vm.isBranchOpen}
                aria-controls={BRANCH_LIST_ID}
                onClick={vm.toggleBranch}
              >
                {vm.isBranchOpen ? '지점 접기' : `지점 ${vm.branchCount}곳 펼치기`}
                <ChevronDown
                  className={clsx(styles.chevron, vm.isBranchOpen && styles.chevronUp)}
                  aria-hidden
                />
              </button>
            )}
          </section>
        )}

        <section>
          <div className={styles.sectionHead}>
            <h3 className={styles.sectionTitle}>최근 이동 5건</h3>
            <Link to={vm.historyHref} className={styles.moreLink}>
              전체 보기 ›
            </Link>
          </div>
          {vm.movementRows.length === 0 ? (
            <p className={styles.emptyText}>이동 이력이 없습니다</p>
          ) : (
            <ul className={styles.movements}>
              {vm.movementRows.map((movement) => (
                <li key={movement.id} className={styles.movement}>
                  <span className={styles.movementAt}>{movement.createdAtText}</span>
                  <StockToneBadge
                    kind="movement"
                    value={movement.movementType}
                    label={movement.typeLabel}
                  />
                  <strong
                    className={clsx(
                      styles.movementQuantity,
                      movement.isDecrease ? styles.short : styles.increase,
                    )}
                  >
                    {movement.quantityText}
                  </strong>
                  <span className={clsx(styles.movementWarehouse, styles.ellipsis)}>
                    {movement.warehouseName}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className={styles.footer}>
        <Link to={vm.historyHref} className={styles.historyButton}>
          전체 이력 보기
        </Link>
        {canAdjust && (
          // 목록에서 선택한 행의 부품,창고를 조정한다. 비활성 부품은 조정할 수 없다
          <Button
            type="button"
            className={styles.adjustButton}
            disabled={vm.isItemInactive}
            title={vm.isItemInactive ? '비활성 부품은 재고를 조정할 수 없습니다' : undefined}
            onClick={onAdjust}
          >
            재고 조정
          </Button>
        )}
      </div>
    </aside>
  )
}
