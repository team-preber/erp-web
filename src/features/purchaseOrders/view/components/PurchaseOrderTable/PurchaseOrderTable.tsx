import clsx from 'clsx'
import { Link } from 'react-router'
import {
  PURCHASE_ORDER_SORT_FIELD,
  type PurchaseOrderSortField,
} from '@/features/purchaseOrders/model/purchaseOrder.constants'
import { PurchaseOrderStatusBadge } from '@/features/purchaseOrders/view/components/PurchaseOrderStatusBadge/PurchaseOrderStatusBadge'
import type { PurchaseOrderListRow } from '@/features/purchaseOrders/viewmodel/usePurchaseOrderListViewModel'
import { isEmptyText } from '@/shared/lib/format/empty'
import styles from './PurchaseOrderTable.module.css'

type Column = {
  key: string
  field: PurchaseOrderSortField | null
  label: string
  className?: string
  isNumeric?: boolean
}

// 납품 창고,상세 열은 정렬하지 않는다
const COLUMNS: readonly Column[] = [
  {
    key: 'orderNumber',
    field: PURCHASE_ORDER_SORT_FIELD.ORDER_NUMBER,
    label: 'PO 번호',
    className: styles.colNumber,
  },
  { key: 'vendor', field: PURCHASE_ORDER_SORT_FIELD.VENDOR_NAME, label: '공급사' },
  { key: 'warehouse', field: null, label: '납품 창고', className: styles.colWarehouse },
  {
    key: 'createdAt',
    field: PURCHASE_ORDER_SORT_FIELD.CREATED_AT,
    label: '등록일',
    className: styles.colDate,
  },
  {
    key: 'eta',
    field: PURCHASE_ORDER_SORT_FIELD.EXPECTED_ARRIVAL_DATE,
    label: '도착 희망일',
    className: styles.colEta,
  },
  {
    key: 'lineCount',
    field: PURCHASE_ORDER_SORT_FIELD.LINE_COUNT,
    label: '품목 수',
    className: styles.colLines,
    isNumeric: true,
  },
  {
    key: 'quantity',
    field: PURCHASE_ORDER_SORT_FIELD.TOTAL_QUANTITY,
    label: '총 수량',
    className: styles.colQuantity,
    isNumeric: true,
  },
  {
    key: 'amount',
    field: PURCHASE_ORDER_SORT_FIELD.TOTAL_AMOUNT,
    label: '총 금액',
    className: styles.colAmount,
    isNumeric: true,
  },
  {
    key: 'status',
    field: PURCHASE_ORDER_SORT_FIELD.STATUS,
    label: '상태',
    className: styles.colStatus,
  },
  { key: 'action', field: null, label: '', className: styles.colAction },
]

const SKELETON_ROW_COUNT = 10

type PurchaseOrderTableProps = {
  rows: readonly PurchaseOrderListRow[]
  sortField: PurchaseOrderSortField
  sortDirection: 'asc' | 'desc'
  isLoading: boolean
  onSortChange: (field: PurchaseOrderSortField) => void
}

export function PurchaseOrderTable({
  rows,
  sortField,
  sortDirection,
  isLoading,
  onSortChange,
}: PurchaseOrderTableProps) {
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
                key={column.key}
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
          : rows.map((row) => (
              <tr key={row.id} className={clsx(styles.row, row.isCanceled && styles.canceled)}>
                <td className={styles.td}>
                  <Link to={row.href} className={styles.orderNumber}>
                    {row.orderNumber}
                  </Link>
                </td>
                <td className={clsx(styles.td, styles.ellipsis)} title={row.vendorName}>
                  {row.vendorName}
                </td>
                <td className={clsx(styles.td, styles.ellipsis)} title={row.warehouseName}>
                  {row.warehouseName}
                </td>
                <td className={clsx(styles.td, styles.date)}>{row.createdText}</td>
                <td className={styles.td}>
                  <span className={styles.eta}>
                    <span
                      className={clsx(styles.date, isEmptyText(row.etaText) && styles.emptyDate)}
                    >
                      {row.etaText}
                    </span>
                    {row.etaBadge && (
                      <span className={clsx(styles.dday, row.etaBadge.isLate && styles.ddayLate)}>
                        {row.etaBadge.text}
                      </span>
                    )}
                  </span>
                </td>
                <td className={clsx(styles.td, styles.numeric)}>{row.lineCountText}</td>
                <td className={clsx(styles.td, styles.numeric)}>{row.quantityText}</td>
                <td className={clsx(styles.td, styles.numeric, styles.amount)}>{row.amountText}</td>
                <td className={styles.td}>
                  <PurchaseOrderStatusBadge status={row.status} />
                </td>
                <td className={clsx(styles.td, styles.actionCell)}>
                  <Link
                    to={row.href}
                    className={styles.action}
                    aria-label={`${row.orderNumber} 상세`}
                  >
                    상세 ›
                  </Link>
                </td>
              </tr>
            ))}
      </tbody>
    </table>
  )
}
