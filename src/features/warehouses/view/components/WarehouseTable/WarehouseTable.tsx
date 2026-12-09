import clsx from 'clsx'
import {
  WAREHOUSE_SORT_FIELD,
  type SortDirection,
  type WarehouseSortField,
} from '@/features/warehouses/model/warehouse.constants'
import type { WarehouseListRow } from '@/features/warehouses/viewmodel/useWarehouseListViewModel'
import { Badge } from '@/shared/ui'
import styles from './WarehouseTable.module.css'

type Column = {
  key: string
  label: string
  sortField?: WarehouseSortField
  className?: string
}

// 열 제목 정렬은 API가 받는 필드만 (code · name · active, API WH-01)
const COLUMNS: readonly Column[] = [
  {
    key: 'code',
    label: '창고코드',
    sortField: WAREHOUSE_SORT_FIELD.CODE,
    className: styles.colCode,
  },
  { key: 'name', label: '창고명', sortField: WAREHOUSE_SORT_FIELD.NAME, className: styles.colName },
  { key: 'type', label: '유형', className: styles.colType },
  { key: 'supply', label: '소속 권역', className: styles.colSupply },
  { key: 'address', label: '주소' },
  {
    key: 'status',
    label: '상태',
    sortField: WAREHOUSE_SORT_FIELD.ACTIVE,
    className: styles.colStatus,
  },
]

const SKELETON_ROW_COUNT = 6

type WarehouseTableProps = {
  rows: readonly WarehouseListRow[]
  sortField: WarehouseSortField
  sortDirection: SortDirection
  isLoading: boolean
  onSortChange: (field: WarehouseSortField) => void
}

export function WarehouseTable({
  rows,
  sortField,
  sortDirection,
  isLoading,
  onSortChange,
}: WarehouseTableProps) {
  // 5. JSX
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            {COLUMNS.map((column) => {
              const isSorted = column.sortField === sortField
              const ariaSort = isSorted
                ? sortDirection === 'asc'
                  ? 'ascending'
                  : 'descending'
                : 'none'
              return (
                <th
                  key={column.key}
                  scope="col"
                  className={clsx(styles.th, column.className)}
                  aria-sort={column.sortField ? ariaSort : undefined}
                >
                  {column.sortField ? (
                    <button
                      type="button"
                      className={clsx(styles.sortButton, isSorted && styles.sorted)}
                      title={`${column.label}(으)로 정렬`}
                      onClick={() => column.sortField && onSortChange(column.sortField)}
                    >
                      {column.label}
                      <span className={styles.sortArrow} aria-hidden>
                        {isSorted ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}
                      </span>
                    </button>
                  ) : (
                    <span className={styles.headLabel}>{column.label}</span>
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
            : rows.map((row) => (
                <tr key={row.id} className={clsx(styles.row, !row.isActive && styles.inactive)}>
                  <td className={clsx(styles.td, styles.code)}>{row.code}</td>
                  <td className={clsx(styles.td, styles.name)}>{row.name}</td>
                  <td className={styles.td}>
                    <span
                      className={clsx(styles.typeTag, row.isHq ? styles.typeHq : styles.typeBranch)}
                    >
                      {row.typeLabel}
                    </span>
                  </td>
                  <td className={clsx(styles.td, styles.secondary)}>{row.supplyWarehouseText}</td>
                  <td className={clsx(styles.td, styles.muted)}>
                    {/* 긴 주소는 두 줄까지만 보이고 마우스를 올리면 전체를 보여준다 */}
                    <span className={styles.address} title={row.addressText}>
                      {row.addressText}
                    </span>
                  </td>
                  <td className={styles.td}>
                    <Badge tone={row.isActive ? 'success' : 'neutral'}>{row.statusLabel}</Badge>
                  </td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  )
}
