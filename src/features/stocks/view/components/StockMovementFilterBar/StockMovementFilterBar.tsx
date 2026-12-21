import clsx from 'clsx'
import { RotateCcw, Search, X } from 'lucide-react'
import type { FormEvent } from 'react'
import {
  STOCK_MOVEMENT_KEYWORD_MAX_LENGTH,
  type StockMovementTypeFilter,
} from '@/features/stocks/model/stockMovement.constants'
import {
  Button,
  SearchSelect,
  Select,
  type SearchSelectOption,
  type SelectOption,
} from '@/shared/ui'
import styles from './StockMovementFilterBar.module.css'

type StockMovementFilterBarProps = {
  keyword: string
  itemSku: string
  // false면 창고 필터를 그리지 않는다 (지점 역할)
  canFilterWarehouse: boolean
  warehouse: string
  warehouseOptions: readonly SearchSelectOption[]
  warehouseNote: string
  isWarehouseLoading: boolean
  isWarehouseError: boolean
  type: StockMovementTypeFilter
  typeOptions: readonly SelectOption<StockMovementTypeFilter>[]
  from: string
  to: string
  isRangeReversed: boolean
  rangeNotice: string
  isSearching: boolean
  onKeywordChange: (keyword: string) => void
  onSearch: () => void
  onClearItemSku: () => void
  onWarehouseChange: (warehouse: string) => void
  onTypeChange: (type: StockMovementTypeFilter) => void
  onFromChange: (from: string) => void
  onToChange: (to: string) => void
  onReset: () => void
}

export function StockMovementFilterBar({
  keyword,
  itemSku,
  canFilterWarehouse,
  warehouse,
  warehouseOptions,
  warehouseNote,
  isWarehouseLoading,
  isWarehouseError,
  type,
  typeOptions,
  from,
  to,
  isRangeReversed,
  rangeNotice,
  isSearching,
  onKeywordChange,
  onSearch,
  onClearItemSku,
  onWarehouseChange,
  onTypeChange,
  onFromChange,
  onToChange,
  onReset,
}: StockMovementFilterBarProps) {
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
            aria-label="부품명 또는 코드 검색"
            placeholder="부품명 또는 코드로 검색"
            maxLength={STOCK_MOVEMENT_KEYWORD_MAX_LENGTH}
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={isSearching}>
          검색
        </Button>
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
          aria-label="이동 유형"
          className={styles.type}
          options={typeOptions}
          value={type}
          onValueChange={onTypeChange}
        />
        <div className={styles.period}>
          <span className={styles.periodLabel}>기간</span>
          <input
            type="date"
            aria-label="시작일"
            className={clsx(styles.date, isRangeReversed && styles.dateInvalid)}
            value={from}
            onChange={(event) => onFromChange(event.target.value)}
          />
          <span className={styles.tilde} aria-hidden>
            ~
          </span>
          <input
            type="date"
            aria-label="종료일"
            className={clsx(styles.date, isRangeReversed && styles.dateInvalid)}
            value={to}
            onChange={(event) => onToChange(event.target.value)}
          />
        </div>
        <Button type="button" variant="secondary" onClick={onReset}>
          <RotateCcw className={styles.resetIcon} aria-hidden />
          초기화
        </Button>
      </div>

      {(itemSku || rangeNotice) && (
        <div className={styles.subRow}>
          {itemSku && (
            // 재고 조회 상세 패널에서 들어온 부품 코드 필터
            <span className={styles.skuChip}>
              부품 코드 <strong className={styles.skuCode}>{itemSku}</strong>
              <button
                type="button"
                className={styles.skuClear}
                aria-label="부품 코드 필터 해제"
                onClick={onClearItemSku}
              >
                <X aria-hidden />
              </button>
            </span>
          )}
          {rangeNotice && (
            <p
              className={clsx(styles.notice, isRangeReversed && styles.noticeDanger)}
              role={isRangeReversed ? 'alert' : 'status'}
            >
              {rangeNotice}
            </p>
          )}
        </div>
      )}
    </form>
  )
}
