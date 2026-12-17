import clsx from 'clsx'
import type { ReactNode } from 'react'
import { LIST_PAGE_SIZE_OPTIONS } from '@/shared/constants/pagination'
import { formatNumber } from '@/shared/lib/format/number'
import { Button } from '@/shared/ui/Button/Button'
import { ErrorState } from '@/shared/ui/ErrorState/ErrorState'
import { Pagination } from '@/shared/ui/Pagination/Pagination'
import { Select } from '@/shared/ui/Select/Select'
import styles from './ListCard.module.css'

type ListCardProps = {
  label: string
  children: ReactNode

  notice?: string
  isError?: boolean
  errorMessage?: string
  onRetry: () => void
  isEmpty?: boolean
  emptyMessage?: string
  onReset?: () => void

  // 하단 줄: 총 N건, 안내 문구, 페이지당, 번호
  totalElements: number
  unit: string
  hint?: string
  pageSize: number
  onPageSizeChange: (size: number) => void
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  className?: string
}

// 목록 조회 화면 공통 카드: 표 영역 + 하단 줄
export function ListCard({
  label,
  children,
  notice,
  isError = false,
  errorMessage = '목록을 불러오지 못했습니다.',
  onRetry,
  isEmpty = false,
  emptyMessage = '조건에 맞는 항목이 없습니다.',
  onReset,
  totalElements,
  unit,
  hint,
  pageSize,
  onPageSizeChange,
  page,
  totalPages,
  onPageChange,
  className,
}: ListCardProps) {
  // 2. 계산값
  const renderBody = () => {
    if (notice) return <p className={styles.notice}>{notice}</p>
    if (isError) return <ErrorState message={errorMessage} onRetry={onRetry} />
    if (isEmpty) {
      return (
        <div className={styles.empty}>
          <p>{emptyMessage}</p>
          {onReset && (
            <Button type="button" variant="secondary" onClick={onReset}>
              필터 초기화
            </Button>
          )}
        </div>
      )
    }
    return children
  }

  // 5. JSX
  return (
    <section className={clsx(styles.card, className)} aria-label={label}>
      <div className={styles.body}>{renderBody()}</div>

      <div className={styles.footer}>
        <span>
          총 <strong className={styles.count}>{formatNumber(totalElements)}</strong>
          {unit}
        </span>
        {hint && <span className={styles.hint}>{hint}</span>}
        <span className={styles.pageSizeLabel}>페이지당</span>
        <Select
          aria-label="페이지당 개수"
          className={styles.pageSize}
          options={LIST_PAGE_SIZE_OPTIONS}
          value={String(pageSize)}
          onValueChange={(value) => onPageSizeChange(Number(value))}
        />
        {totalElements > 0 && totalPages > 0 && (
          <Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
        )}
      </div>
    </section>
  )
}
