import clsx from 'clsx'
import { Search, X } from 'lucide-react'
import type { FormEvent } from 'react'
import {
  SALES_ORDER_KEYWORD_MAX_LENGTH,
  type SalesOrderStatus,
} from '@/features/salesOrders/model/salesOrder.constants'
import type { SalesOrderStatusChip } from '@/features/salesOrders/viewmodel/salesOrderListShared'
import {
  Button,
  SearchSelect,
  Select,
  type SearchSelectOption,
  type SelectOption,
} from '@/shared/ui'
import styles from './SalesOrderFilterBar.module.css'

// 본사 목록만: 요청 지점 선택 (지점 목록은 넘기지 않는다)
type BranchFilter = {
  value: string
  options: readonly SearchSelectOption[]
  isLoading: boolean
  isError: boolean
  onChange: (branch: string) => void
}

type SalesOrderFilterBarProps = {
  keyword: string
  branchFilter?: BranchFilter
  from: string
  to: string
  rangeError: string
  statusChips: readonly SalesOrderStatusChip[]
  activeCountText: string
  receivedCountText: string
  closedCountText: string
  isOverdueOnly: boolean
  sort: string
  sortOptions: readonly SelectOption<string>[]
  isSearching: boolean
  onKeywordChange: (keyword: string) => void
  onSearch: () => void
  onFromChange: (from: string) => void
  onToChange: (to: string) => void
  onStatusToggle: (status: SalesOrderStatus) => void
  onOverdueClear: () => void
  onSortChange: (sort: string) => void
  onReset: () => void
}

// 발주 요청 목록 검색, 필터 (본사 목록, 지점 목록 공용)
export function SalesOrderFilterBar({
  keyword,
  branchFilter,
  from,
  to,
  rangeError,
  statusChips,
  activeCountText,
  receivedCountText,
  closedCountText,
  isOverdueOnly,
  sort,
  sortOptions,
  isSearching,
  onKeywordChange,
  onSearch,
  onFromChange,
  onToChange,
  onStatusToggle,
  onOverdueClear,
  onSortChange,
  onReset,
}: SalesOrderFilterBarProps) {
  // 3. 핸들러
  // form submit으로 검색 버튼 클릭과 검색어 Enter를 함께 처리
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSearch()
  }

  // 5. JSX
  return (
    <form className={styles.filterBar} aria-label="검색 및 필터" onSubmit={handleSubmit}>
      <div className={styles.row}>
        <div className={styles.searchBox}>
          <Search className={styles.searchIcon} aria-hidden />
          <input
            type="search"
            className={styles.searchInput}
            aria-label="요청번호 또는 요청자 이름 검색"
            placeholder="요청번호 또는 요청자 이름"
            maxLength={SALES_ORDER_KEYWORD_MAX_LENGTH}
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={isSearching}>
          검색
        </Button>
        {branchFilter && (
          <SearchSelect
            aria-label="요청 지점"
            className={styles.branch}
            options={branchFilter.options}
            value={branchFilter.value}
            onValueChange={branchFilter.onChange}
            searchPlaceholder="지점명 검색"
            emptyText="일치하는 지점이 없습니다"
            footerNote="비활성 지점의 지난 요청도 조회됩니다"
            isLoading={branchFilter.isLoading}
            isError={branchFilter.isError}
          />
        )}
        <div className={styles.period}>
          <span className={styles.label}>요청일</span>
          <input
            type="date"
            aria-label="시작일"
            className={clsx(styles.date, rangeError && styles.dateInvalid)}
            value={from}
            onChange={(event) => onFromChange(event.target.value)}
          />
          <span className={styles.label} aria-hidden>
            ~
          </span>
          <input
            type="date"
            aria-label="종료일"
            className={clsx(styles.date, rangeError && styles.dateInvalid)}
            value={to}
            onChange={(event) => onToChange(event.target.value)}
          />
        </div>
        {rangeError && (
          <p className={styles.error} role="alert">
            {rangeError}
          </p>
        )}
        <Select
          aria-label="정렬"
          className={styles.sort}
          options={sortOptions}
          value={sort}
          onValueChange={onSortChange}
        />
        <Button type="button" variant="secondary" onClick={onReset}>
          초기화
        </Button>
      </div>

      <div className={styles.row}>
        <div className={styles.chips} role="group" aria-label="상태">
          <span className={styles.label}>상태</span>
          {statusChips.map((chip) => (
            <button
              key={chip.status}
              type="button"
              className={clsx(styles.chip, chip.isPressed && styles.chipOn)}
              aria-pressed={chip.isPressed}
              onClick={() => onStatusToggle(chip.status)}
            >
              {chip.status}
            </button>
          ))}
        </div>
        <p className={styles.counts} title="완료 · 취소/거절은 최근 30일 기준">
          진행 중 <strong>{activeCountText}</strong>, 완료 <strong>{receivedCountText}</strong>,
          취소/거절 <strong>{closedCountText}</strong>
        </p>
        {isOverdueOnly && (
          <button type="button" className={styles.overdueChip} onClick={onOverdueClear}>
            지연만
            <X className={styles.chipIcon} aria-label="지연 필터 해제" />
          </button>
        )}
      </div>
    </form>
  )
}
