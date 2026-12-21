import clsx from 'clsx'
import type { KeyboardEvent } from 'react'
import type { SortDirection } from '@/features/stocks/model/stock.constants'
import {
  STOCK_MOVEMENT_SORT_FIELD,
  type StockMovementSortField,
} from '@/features/stocks/model/stockMovement.constants'
import { StockToneBadge } from '@/features/stocks/view/components/StockToneBadge/StockToneBadge'
import type { StockMovementListItem } from '@/features/stocks/viewmodel/useStockMovementListViewModel'
import styles from './StockMovementTable.module.css'

type Column = {
  field: StockMovementSortField | null
  label: string
  className?: string
  isNumeric?: boolean
}

// 작업번호,상세 열은 정렬하지 않는다
const COLUMNS: readonly Column[] = [
  { field: STOCK_MOVEMENT_SORT_FIELD.CREATED_AT, label: '일시', className: styles.colTime },
  { field: STOCK_MOVEMENT_SORT_FIELD.ITEM_NAME, label: '부품' },
  {
    field: STOCK_MOVEMENT_SORT_FIELD.WAREHOUSE_NAME,
    label: '창고',
    className: styles.colWarehouse,
  },
  { field: STOCK_MOVEMENT_SORT_FIELD.MOVEMENT_TYPE, label: '유형', className: styles.colType },
  {
    field: STOCK_MOVEMENT_SORT_FIELD.DELTA_QUANTITY,
    label: '수량',
    className: styles.colQuantity,
    isNumeric: true,
  },
  { field: null, label: '작업번호', className: styles.colReference },
  { field: null, label: '', className: styles.colAction },
]

const SKELETON_ROW_COUNT = 10

type StockMovementTableProps = {
  items: readonly StockMovementListItem[]
  sortField: StockMovementSortField
  sortDirection: SortDirection
  isLoading: boolean
  onSortChange: (field: StockMovementSortField) => void
  onOpenDetail: (movementId: number) => void
}

export function StockMovementTable({
  items,
  sortField,
  sortDirection,
  isLoading,
  onSortChange,
  onOpenDetail,
}: StockMovementTableProps) {
  // 3. 핸들러
  // 키보드로 행을 열 때 (Enter,Space)
  const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, movementId: number) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onOpenDetail(movementId)
  }

  // 5. JSX
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          {COLUMNS.map((column) => {
            const { field } = column
            const isSorted = field === sortField
            const ariaSort =
              field === null
                ? undefined
                : isSorted
                  ? sortDirection === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none'
            return (
              <th
                key={column.label || 'action'}
                scope="col"
                className={clsx(styles.th, column.className, column.isNumeric && styles.numeric)}
                aria-sort={ariaSort}
              >
                {field === null ? (
                  column.label && <span className={styles.plainHead}>{column.label}</span>
                ) : (
                  <button
                    type="button"
                    className={clsx(styles.sortButton, isSorted && styles.sorted)}
                    onClick={() => onSortChange(field)}
                  >
                    {column.label}
                    <span className={styles.sortArrow} aria-hidden>
                      {isSorted ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                )}
              </th>
            )
          })}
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
          : items.map((item) => {
              if (item.kind === 'day') {
                // 일시 정렬일 때 날짜 묶음 줄
                return (
                  <tr key={item.key} className={styles.dayRow}>
                    <td colSpan={COLUMNS.length} className={styles.dayCell}>
                      {item.dayText} <span className={styles.dayCount}>{item.countText}</span>
                    </td>
                  </tr>
                )
              }
              return (
                // 행을 누르면 상세 모달
                <tr
                  key={item.key}
                  className={clsx(styles.row, styles.clickable)}
                  tabIndex={0}
                  title="재고 이동 상세 보기"
                  onClick={() => onOpenDetail(item.id)}
                  onKeyDown={(event) => handleRowKeyDown(event, item.id)}
                >
                  <td className={clsx(styles.td, styles.time)}>{item.timeText}</td>
                  <td className={clsx(styles.td, styles.ellipsis)} title={item.itemName}>
                    <span className={styles.itemName}>{item.itemName}</span>{' '}
                    <span className={styles.itemSku}>{item.itemSku}</span>
                  </td>
                  <td className={clsx(styles.td, styles.ellipsis)} title={item.warehouseName}>
                    {item.warehouseName}
                  </td>
                  <td className={styles.td}>
                    <StockToneBadge
                      kind="movement"
                      value={item.movementType}
                      label={item.typeLabel}
                    />
                  </td>
                  <td
                    className={clsx(
                      styles.td,
                      styles.numeric,
                      styles.quantity,
                      item.isDecrease ? styles.decrease : styles.increase,
                    )}
                  >
                    {item.quantityText}
                  </td>
                  <td className={clsx(styles.td, styles.reference, styles.ellipsis)}>
                    {item.referenceText}
                  </td>
                  <td className={clsx(styles.td, styles.action)}>상세 ›</td>
                </tr>
              )
            })}
      </tbody>
    </table>
  )
}
