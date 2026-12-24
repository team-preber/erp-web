import clsx from 'clsx'
import { CircleCheck, CircleSlash, Eye, MoreVertical, Pencil } from 'lucide-react'
import {
  WAREHOUSE_SORT_FIELD,
  type SortDirection,
  type WarehouseSortField,
} from '@/features/warehouses/model/warehouse.constants'
import type { WarehouseListRow } from '@/features/warehouses/viewmodel/useWarehouseListViewModel'
import { WarehouseTypeTag } from '@/features/warehouses/view/components/WarehouseTypeTag/WarehouseTypeTag'
import { Badge, DropdownMenu, type DropdownMenuItem } from '@/shared/ui'
import { isEmptyText } from '@/shared/lib/format/empty'
import styles from './WarehouseTable.module.css'

type Column = {
  key: string
  label: string
  sortField?: WarehouseSortField
  className?: string
}

// 열 제목 정렬은 API가 받는 필드만 (code,name,active)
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
  canWrite: boolean
  onSortChange: (field: WarehouseSortField) => void
  onOpenDetail: (warehouseId: number) => void
  onEdit: (warehouseId: number) => void
  onRequestStatusChange: (warehouseId: number) => void
}

export function WarehouseTable({
  rows,
  sortField,
  sortDirection,
  isLoading,
  canWrite,
  onSortChange,
  onOpenDetail,
  onEdit,
  onRequestStatusChange,
}: WarehouseTableProps) {
  // 2. 계산값
  const columnCount = COLUMNS.length + (canWrite ? 1 : 0)

  // 액션 메뉴는 쓰기 권한이 있을 때만
  const getMenuItems = (row: WarehouseListRow): DropdownMenuItem[] => [
    { key: 'detail', label: '상세 보기', icon: Eye, onSelect: () => onOpenDetail(row.id) },
    { key: 'edit', label: '수정', icon: Pencil, onSelect: () => onEdit(row.id) },
    {
      key: 'status',
      label: row.isActive ? '비활성' : '비활성 해제',
      icon: row.isActive ? CircleSlash : CircleCheck,
      tone: row.isActive ? 'danger' : 'success',
      hasDivider: true,
      onSelect: () => onRequestStatusChange(row.id),
    },
  ]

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
            {canWrite && (
              <th scope="col" className={clsx(styles.th, styles.colAction)}>
                <span className={styles.headLabel}>액션</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {isLoading
            ? Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
                <tr key={`skeleton-${index}`} className={styles.row} aria-hidden>
                  <td colSpan={columnCount} className={styles.td}>
                    <span className={styles.skeleton} />
                  </td>
                </tr>
              ))
            : rows.map((row) => (
                // 행 어디를 눌러도 상세가 열린다. 키보드로는 창고코드 버튼으로 연다
                <tr
                  key={row.id}
                  className={clsx(styles.row, styles.clickable, !row.isActive && styles.inactive)}
                  onClick={() => onOpenDetail(row.id)}
                >
                  <td className={styles.td}>
                    <button
                      type="button"
                      className={styles.codeButton}
                      title="창고 상세"
                      onClick={(event) => {
                        // 행 클릭과 겹쳐 두 번 열리지 않게 한다
                        event.stopPropagation()
                        onOpenDetail(row.id)
                      }}
                    >
                      {row.code}
                    </button>
                  </td>
                  <td className={clsx(styles.td, styles.name)}>{row.name}</td>
                  <td className={styles.td}>
                    <WarehouseTypeTag isHq={row.isHq} label={row.typeLabel} />
                  </td>
                  <td className={clsx(styles.td, styles.secondary)}>
                    {isEmptyText(row.supplyWarehouseText) ? (
                      <span className={styles.emptyRegion}>{row.supplyWarehouseText}</span>
                    ) : (
                      row.supplyWarehouseText
                    )}
                  </td>
                  <td className={clsx(styles.td, styles.muted)}>
                    {/* 긴 주소는 두 줄까지만 보이고 마우스를 올리면 전체를 보여준다 */}
                    <span className={styles.address} title={row.addressText}>
                      {row.addressText}
                    </span>
                  </td>
                  <td className={styles.td}>
                    <Badge tone={row.isActive ? 'success' : 'neutral'}>{row.statusLabel}</Badge>
                  </td>
                  {canWrite && (
                    // 메뉴를 열거나 고를 때 행 클릭(상세 열기)이 함께 일어나지 않게 막는다
                    <td
                      className={clsx(styles.td, styles.colAction)}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <DropdownMenu
                        triggerLabel={`${row.code} 행 액션`}
                        triggerIcon={<MoreVertical aria-hidden />}
                        items={getMenuItems(row)}
                      />
                    </td>
                  )}
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  )
}
