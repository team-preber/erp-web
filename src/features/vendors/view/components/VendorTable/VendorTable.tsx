import clsx from 'clsx'
import { CircleCheck, CircleSlash, Eye, MoreVertical } from 'lucide-react'
import { Link } from 'react-router'
import {
  VENDOR_SORT_FIELD,
  type SortDirection,
  type VendorSortField,
} from '@/features/vendors/model/vendor.constants'
import type { VendorListRow } from '@/features/vendors/viewmodel/useVendorListViewModel'
import { Badge, DropdownMenu, type DropdownMenuItem } from '@/shared/ui'
import { isEmptyText } from '@/shared/lib/format/empty'
import styles from './VendorTable.module.css'

type Column = {
  key: string
  label: string
  sortField?: VendorSortField
  className?: string
}

// 열 제목 정렬은 API가 받는 필드만 (code, name, lastConfirmedAt)
const COLUMNS: readonly Column[] = [
  {
    key: 'code',
    label: '공급사코드',
    sortField: VENDOR_SORT_FIELD.CODE,
    className: styles.colCode,
  },
  { key: 'name', label: '공급사명', sortField: VENDOR_SORT_FIELD.NAME },
  { key: 'categories', label: '담당 부품 영역', className: styles.colCategories },
  { key: 'contact', label: '담당자 / 연락처', className: styles.colContact },
  { key: 'paymentTerms', label: '결제 조건', className: styles.colTerms },
  {
    key: 'lastConfirmedAt',
    label: '최근 거래',
    sortField: VENDOR_SORT_FIELD.LAST_CONFIRMED_AT,
    className: styles.colLast,
  },
  { key: 'status', label: '상태', className: styles.colStatus },
]

const SKELETON_ROW_COUNT = 6

type VendorTableProps = {
  rows: readonly VendorListRow[]
  sortField: VendorSortField
  sortDirection: SortDirection
  isLoading: boolean
  onSortChange: (field: VendorSortField) => void
  onOpenDetail: (vendorId: number) => void
  onRequestStatusChange: (vendorId: number) => void
}

export function VendorTable({
  rows,
  sortField,
  sortDirection,
  isLoading,
  onSortChange,
  onOpenDetail,
  onRequestStatusChange,
}: VendorTableProps) {
  // 2. 계산값
  const columnCount = COLUMNS.length + 1

  const getMenuItems = (row: VendorListRow): DropdownMenuItem[] => [
    { key: 'detail', label: '상세 보기', icon: Eye, onSelect: () => onOpenDetail(row.id) },
    {
      key: 'status',
      label: row.isActive ? '비활성화' : '활성화',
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
            <th scope="col" className={clsx(styles.th, styles.colAction)}>
              <span className={styles.headLabel}>액션</span>
            </th>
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
                <tr key={row.id} className={clsx(styles.row, !row.isActive && styles.inactive)}>
                  <td className={clsx(styles.td, styles.code)}>{row.code}</td>
                  <td className={clsx(styles.td, styles.name)}>
                    <Link to={row.detailHref} className={styles.nameLink}>
                      {row.name}
                    </Link>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.chips}>
                      {row.categoryChips.map((name) => (
                        <span key={name} className={styles.chip}>
                          {name}
                        </span>
                      ))}
                      {row.categoryMoreText && (
                        <span
                          className={styles.more}
                          title={row.categoryAllText}
                          aria-label={`담당 부품 영역 전체: ${row.categoryAllText}`}
                        >
                          {row.categoryMoreText}
                        </span>
                      )}
                    </span>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.contact}>
                      <span>{row.contactNameText}</span>
                      {row.phoneText && <span className={styles.phone}>{row.phoneText}</span>}
                    </span>
                  </td>
                  <td className={clsx(styles.td, styles.secondary)}>{row.paymentTermsText}</td>
                  <td className={clsx(styles.td, styles.secondary)}>
                    {isEmptyText(row.lastConfirmedText) ? (
                      <span className={styles.emptyDate}>{row.lastConfirmedText}</span>
                    ) : (
                      row.lastConfirmedText
                    )}
                  </td>
                  <td className={styles.td}>
                    <Badge tone={row.isActive ? 'success' : 'neutral'}>{row.statusLabel}</Badge>
                  </td>
                  <td className={clsx(styles.td, styles.colAction)}>
                    <DropdownMenu
                      triggerLabel={`${row.code} 행 액션`}
                      triggerIcon={<MoreVertical aria-hidden />}
                      items={getMenuItems(row)}
                    />
                  </td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  )
}
