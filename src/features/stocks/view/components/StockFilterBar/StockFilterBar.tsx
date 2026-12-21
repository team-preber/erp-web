import { RotateCcw, Search } from 'lucide-react'
import type { FormEvent } from 'react'
import {
  STOCK_KEYWORD_MAX_LENGTH,
  type StockStatusFilter,
} from '@/features/stocks/model/stock.constants'
import {
  Button,
  SearchSelect,
  Select,
  type SearchSelectOption,
  type SelectOption,
} from '@/shared/ui'
import styles from './StockFilterBar.module.css'

type StockFilterBarProps = {
  keyword: string
  // false면 창고 필터를 그리지 않는다 (지점 역할)
  canFilterWarehouse: boolean
  warehouse: string
  warehouseOptions: readonly SearchSelectOption[]
  warehouseNote: string
  isWarehouseLoading: boolean
  isWarehouseError: boolean
  status: StockStatusFilter
  statusOptions: readonly SelectOption<StockStatusFilter>[]
  sort: string
  sortOptions: readonly SelectOption<string>[]
  isSearching: boolean
  onKeywordChange: (keyword: string) => void
  onSearch: () => void
  onWarehouseChange: (warehouse: string) => void
  onStatusChange: (status: StockStatusFilter) => void
  onSortChange: (sort: string) => void
  onReset: () => void
}

export function StockFilterBar({
  keyword,
  canFilterWarehouse,
  warehouse,
  warehouseOptions,
  warehouseNote,
  isWarehouseLoading,
  isWarehouseError,
  status,
  statusOptions,
  sort,
  sortOptions,
  isSearching,
  onKeywordChange,
  onSearch,
  onWarehouseChange,
  onStatusChange,
  onSortChange,
  onReset,
}: StockFilterBarProps) {
  // 3. 핸들러
  // form submit으로 검색 버튼 클릭과 검색어 Enter를 함께 처리
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSearch()
  }

  // 5. JSX
  return (
    <form className={styles.filterBar} aria-label="검색 및 필터" onSubmit={handleSubmit}>
      <div className={styles.searchBox}>
        <Search className={styles.searchIcon} aria-hidden />
        <input
          type="search"
          className={styles.searchInput}
          aria-label="부품명 또는 코드 검색"
          placeholder="부품명 또는 코드로 검색"
          maxLength={STOCK_KEYWORD_MAX_LENGTH}
          value={keyword}
          onChange={(event) => onKeywordChange(event.target.value)}
        />
      </div>
      <Button type="submit" disabled={isSearching}>
        검색
      </Button>
      {/* 창고 하나만 선택, 창고명 부분 검색 (선택지가 활성/비활성으로 바뀔 수 있어 SearchSelect) */}
      {canFilterWarehouse && (
        <SearchSelect
          aria-label="권역/지점"
          className={styles.warehouse}
          options={warehouseOptions}
          value={warehouse}
          onValueChange={onWarehouseChange}
          searchPlaceholder="창고명 검색"
          emptyText="일치하는 창고가 없습니다"
          footerNote={warehouseNote}
          isLoading={isWarehouseLoading}
          isError={isWarehouseError}
        />
      )}
      <Select
        aria-label="재고 상태"
        className={styles.status}
        options={statusOptions}
        value={status}
        onValueChange={onStatusChange}
      />
      <Select
        aria-label="정렬"
        className={styles.sort}
        options={sortOptions}
        value={sort}
        onValueChange={onSortChange}
      />
      <Button type="button" variant="secondary" onClick={onReset}>
        <RotateCcw className={styles.resetIcon} aria-hidden />
        초기화
      </Button>
    </form>
  )
}
