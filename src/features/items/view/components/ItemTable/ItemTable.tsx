import clsx from 'clsx'
import { CircleSlash, CircleCheck, Eye, LoaderCircle, MoreVertical } from 'lucide-react'
import type { UIEvent } from 'react'
import {
  ITEM_SORT_FIELD,
  type ItemSortField,
  type SortDirection,
} from '@/features/items/model/item.constants'
import type { ItemListRow } from '@/features/items/viewmodel/useItemListViewModel'
import { Badge, Button, DropdownMenu, type DropdownMenuItem } from '@/shared/ui'
import styles from './ItemTable.module.css'

// 목록 맨 아래에서 이만큼 남았을 때 다음 10건을 미리 불러온다
const LOAD_MORE_THRESHOLD = 8

type Column = {
  key: string
  label: string
  sortField?: ItemSortField
  isNumeric?: boolean
  className?: string
}

// 헤더 정렬은 안내북 정의 컬럼만 (단가 · 수정일 제외, 화면 명세 IM-01 결정)
const COLUMNS: readonly Column[] = [
  { key: 'sku', label: '부품코드', sortField: ITEM_SORT_FIELD.SKU, className: styles.colSku },
  { key: 'name', label: '부품명', sortField: ITEM_SORT_FIELD.NAME },
  {
    key: 'category',
    label: '분류',
    sortField: ITEM_SORT_FIELD.CATEGORY,
    className: styles.colCategory,
  },
  { key: 'unit', label: '단위', sortField: ITEM_SORT_FIELD.UNIT, className: styles.colUnit },
  {
    key: 'safety',
    label: '안전재고',
    sortField: ITEM_SORT_FIELD.SAFETY_QUANTITY,
    isNumeric: true,
    className: styles.colSafety,
  },
  { key: 'price', label: '단가 (원)', isNumeric: true, className: styles.colPrice },
  { key: 'status', label: '상태', sortField: ITEM_SORT_FIELD.ACTIVE, className: styles.colStatus },
  { key: 'updated', label: '수정일', className: styles.colUpdated },
]

type ItemTableProps = {
  rows: readonly ItemListRow[]
  sortField: ItemSortField
  sortDirection: SortDirection
  canWrite: boolean
  isLoading: boolean
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isNextPageError: boolean
  onSortChange: (field: ItemSortField) => void
  onOpenDetail: (itemId: number) => void
  onRequestStatusChange: (itemId: number) => void
  onLoadMore: () => void
  onVisiblePageChange: (page: number) => void
}

export function ItemTable({
  rows,
  sortField,
  sortDirection,
  canWrite,
  isLoading,
  hasNextPage,
  isFetchingNextPage,
  isNextPageError,
  onSortChange,
  onOpenDetail,
  onRequestStatusChange,
  onLoadMore,
  onVisiblePageChange,
}: ItemTableProps) {
  // 2. 계산값
  const isLast = rows.length > 0 && !hasNextPage && !isFetchingNextPage

  // 3. 핸들러
  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const container = event.currentTarget
    // 맨 위에 보이는 행의 페이지를 현재 페이지로 표시한다 (머리 행 높이만큼 아래 기준)
    const header = container.querySelector('thead')
    const top = container.scrollTop + (header?.offsetHeight ?? 0)
    const firstVisible = Array.from(
      container.querySelectorAll<HTMLTableRowElement>('tbody tr'),
    ).find((row) => row.offsetTop + row.offsetHeight > top)
    if (firstVisible?.dataset.page) onVisiblePageChange(Number(firstVisible.dataset.page))

    const remaining = container.scrollHeight - container.scrollTop - container.clientHeight
    if (remaining < LOAD_MORE_THRESHOLD && !isNextPageError) onLoadMore()
  }

  const getMenuItems = (row: ItemListRow): DropdownMenuItem[] => [
    { key: 'detail', label: '상세 보기', icon: Eye, onSelect: () => onOpenDetail(row.id) },
    // ⋮ 메뉴에 '수정'은 두지 않는다. 수정은 상세 모달의 "편집하기"로만 (화면 명세 IM-01)
    ...(canWrite
      ? [
          {
            key: 'status',
            label: row.isActive ? '비활성화' : '활성화',
            icon: row.isActive ? CircleSlash : CircleCheck,
            tone: row.isActive ? ('danger' as const) : ('success' as const),
            hasDivider: true,
            onSelect: () => onRequestStatusChange(row.id),
          },
        ]
      : []),
  ]

  // 5. JSX
  return (
    <div className={styles.scroll} onScroll={handleScroll}>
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
                  className={clsx(styles.th, column.className, column.isNumeric && styles.numeric)}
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
              <span className={styles.srOnly}>행 액션</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {isLoading
            ? Array.from({ length: 6 }, (_, index) => (
                <tr key={`skeleton-${index}`} className={styles.row} aria-hidden>
                  <td colSpan={COLUMNS.length + 1} className={styles.td}>
                    <span className={styles.skeleton} />
                  </td>
                </tr>
              ))
            : rows.map((row) => (
                <tr
                  key={row.id}
                  data-page={row.pageNumber}
                  className={clsx(styles.row, !row.isActive && styles.inactive)}
                >
                  <td className={clsx(styles.td, styles.colSku)}>
                    <button
                      type="button"
                      className={styles.skuButton}
                      title="부품 상세 (IM-02)"
                      onClick={() => onOpenDetail(row.id)}
                    >
                      {row.sku}
                    </button>
                  </td>
                  <td className={clsx(styles.td, styles.name)}>{row.name}</td>
                  <td className={clsx(styles.td, styles.muted, styles.ellipsis)}>
                    {row.categoryText}
                  </td>
                  <td className={clsx(styles.td, styles.muted)}>{row.unit}</td>
                  <td className={clsx(styles.td, styles.numeric)}>{row.safetyQuantityText}</td>
                  <td className={clsx(styles.td, styles.numeric)}>{row.unitPriceText}</td>
                  <td className={styles.td}>
                    <Badge tone={row.isActive ? 'success' : 'neutral'}>{row.statusLabel}</Badge>
                  </td>
                  <td className={clsx(styles.td, styles.muted, styles.numeric)}>
                    {row.updatedText}
                  </td>
                  <td className={clsx(styles.td, styles.colAction)}>
                    <DropdownMenu
                      triggerLabel={`${row.sku} 행 액션`}
                      triggerIcon={<MoreVertical aria-hidden />}
                      items={getMenuItems(row)}
                    />
                  </td>
                </tr>
              ))}
        </tbody>
      </table>

      {isFetchingNextPage && (
        <p className={styles.footerMessage}>
          <LoaderCircle className={styles.spinner} aria-hidden />
          다음 10건을 불러오는 중…
        </p>
      )}
      {isNextPageError && (
        <div className={styles.footerMessage} role="alert">
          불러오지 못했습니다
          <Button type="button" variant="secondary" onClick={onLoadMore}>
            다시 시도
          </Button>
        </div>
      )}
      {isLast && (
        <p className={clsx(styles.footerMessage, styles.lastMessage)}>마지막 항목입니다</p>
      )}
    </div>
  )
}
