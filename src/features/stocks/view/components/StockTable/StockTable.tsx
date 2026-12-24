import clsx from 'clsx'
import type { KeyboardEvent } from 'react'
import {
  STOCK_SORT_FIELD,
  type SortDirection,
  type StockSortField,
} from '@/features/stocks/model/stock.constants'
import { StockToneBadge } from '@/features/stocks/view/components/StockToneBadge/StockToneBadge'
import type { StockListRow } from '@/features/stocks/viewmodel/useStockListViewModel'
import { isEmptyText } from '@/shared/lib/format/empty'
import styles from './StockTable.module.css'

type Column = {
  field: StockSortField
  label: string
  className?: string
  isNumeric?: boolean
}

// 7개 열 모두 정렬 가능
const COLUMNS: readonly Column[] = [
  { field: STOCK_SORT_FIELD.ITEM_SKU, label: '부품코드', className: styles.colSku },
  { field: STOCK_SORT_FIELD.ITEM_NAME, label: '부품명' },
  { field: STOCK_SORT_FIELD.WAREHOUSE_NAME, label: '창고', className: styles.colWarehouse },
  {
    field: STOCK_SORT_FIELD.CURRENT_QUANTITY,
    label: '현재고',
    className: styles.colQuantity,
    isNumeric: true,
  },
  {
    field: STOCK_SORT_FIELD.SAFETY_QUANTITY,
    label: '안전재고',
    className: styles.colQuantity,
    isNumeric: true,
  },
  { field: STOCK_SORT_FIELD.STATUS, label: '상태', className: styles.colStatus },
  { field: STOCK_SORT_FIELD.LAST_ADJUSTED_AT, label: '최근 조정일', className: styles.colDate },
]

const SKELETON_ROW_COUNT = 8

type StockTableProps = {
  rows: readonly StockListRow[]
  sortField: StockSortField | null
  sortDirection: SortDirection
  selectedStockId: number | null
  isLoading: boolean
  onSortChange: (field: StockSortField) => void
  onSelect: (stockId: number) => void
}

export function StockTable({
  rows,
  sortField,
  sortDirection,
  selectedStockId,
  isLoading,
  onSortChange,
  onSelect,
}: StockTableProps) {
  // 3. 핸들러
  // 키보드로 행을 고를 때 (Enter,Space)
  const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, stockId: number) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onSelect(stockId)
  }

  // 5. JSX
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            {COLUMNS.map((column) => {
              const isSorted = column.field === sortField
              const ariaSort = isSorted
                ? sortDirection === 'asc'
                  ? 'ascending'
                  : 'descending'
                : 'none'
              return (
                <th
                  key={column.field}
                  scope="col"
                  className={clsx(styles.th, column.className, column.isNumeric && styles.numeric)}
                  aria-sort={ariaSort}
                >
                  <button
                    type="button"
                    className={clsx(styles.sortButton, isSorted && styles.sorted)}
                    title={`${column.label}(으)로 정렬`}
                    onClick={() => onSortChange(column.field)}
                  >
                    {column.label}
                    <span className={styles.sortArrow} aria-hidden>
                      {isSorted ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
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
            : rows.map((row) => {
                const isSelected = row.id === selectedStockId
                return (
                  // 행을 누르면 오른쪽 패널에 그 부품의 상세가 나온다
                  <tr
                    key={row.id}
                    className={clsx(styles.row, styles.clickable, isSelected && styles.selected)}
                    aria-selected={isSelected}
                    tabIndex={0}
                    onClick={() => onSelect(row.id)}
                    onKeyDown={(event) => handleRowKeyDown(event, row.id)}
                  >
                    <td className={clsx(styles.td, styles.sku)}>{row.itemSku}</td>
                    <td className={clsx(styles.td, styles.name)} title={row.itemName}>
                      {row.itemName}
                    </td>
                    <td className={clsx(styles.td, styles.warehouse)} title={row.warehouseName}>
                      {row.warehouseName}
                    </td>
                    <td
                      className={clsx(
                        styles.td,
                        styles.numeric,
                        styles.quantity,
                        row.isShort && styles.short,
                      )}
                    >
                      {row.quantityText}
                    </td>
                    <td className={clsx(styles.td, styles.numeric, styles.secondary)}>
                      {row.safetyText}
                    </td>
                    <td className={styles.td}>
                      <StockToneBadge kind="status" value={row.status} label={row.statusLabel} />
                    </td>
                    <td className={clsx(styles.td, styles.secondary)}>
                      {isEmptyText(row.lastAdjustedText) ? (
                        <span className={styles.emptyDate}>{row.lastAdjustedText}</span>
                      ) : (
                        row.lastAdjustedText
                      )}
                    </td>
                  </tr>
                )
              })}
        </tbody>
      </table>
    </div>
  )
}
