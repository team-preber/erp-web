import clsx from 'clsx'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import styles from './Pagination.module.css'

const PAGE_GROUP_SIZE = 10

type PaginationProps = {
    // 현재 페이지 (1부터)
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

// 페이지네이션(페이지당 10개씩)
export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  // 2. 계산값
  const groupStart = Math.floor((page - 1) / PAGE_GROUP_SIZE) * PAGE_GROUP_SIZE + 1
  const groupEnd = Math.min(groupStart + PAGE_GROUP_SIZE - 1, totalPages)
  const pages = Array.from({ length: groupEnd - groupStart + 1 }, (_, index) => groupStart + index)
  const isFirst = page <= 1
  const isLast = page >= totalPages

  // 5. JSX
  return (
    <nav className={styles.pagination} aria-label="페이지">
      <button
        type="button"
        className={styles.arrow}
        aria-label="첫 페이지"
        disabled={isFirst}
        onClick={() => onPageChange(1)}
      >
        <ChevronsLeft aria-hidden />
      </button>
      <button
        type="button"
        className={styles.arrow}
        aria-label="이전 페이지"
        disabled={isFirst}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft aria-hidden />
      </button>
      {pages.map((pageNumber) => (
        <button
          key={pageNumber}
          type="button"
          className={clsx(styles.page, pageNumber === page && styles.current)}
          aria-current={pageNumber === page ? 'page' : undefined}
          onClick={() => onPageChange(pageNumber)}
        >
          {pageNumber}
        </button>
      ))}
      <button
        type="button"
        className={styles.arrow}
        aria-label="다음 페이지"
        disabled={isLast}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight aria-hidden />
      </button>
      <button
        type="button"
        className={styles.arrow}
        aria-label="마지막 페이지"
        disabled={isLast}
        onClick={() => onPageChange(totalPages)}
      >
        <ChevronsRight aria-hidden />
      </button>
    </nav>
  )
}
