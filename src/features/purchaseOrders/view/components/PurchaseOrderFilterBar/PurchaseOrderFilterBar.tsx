import clsx from 'clsx'
import { RotateCcw, Search, X } from 'lucide-react'
import type { FormEvent } from 'react'
import { PURCHASE_ORDER_KEYWORD_MAX_LENGTH } from '@/features/purchaseOrders/model/purchaseOrder.constants'
import type { PurchaseOrderStatus } from '@/features/purchaseOrders/model/purchaseOrder.constants'
import type { PurchaseOrderStatusChip } from '@/features/purchaseOrders/viewmodel/usePurchaseOrderListViewModel'
import {
  Button,
  SearchSelect,
  Select,
  type SearchSelectOption,
  type SelectOption,
} from '@/shared/ui'
import styles from './PurchaseOrderFilterBar.module.css'

type PurchaseOrderFilterBarProps = {
  keyword: string
  vendor: string
  vendorOptions: readonly SearchSelectOption[]
  isVendorLoading: boolean
  isVendorError: boolean
  warehouse: string
  warehouseOptions: readonly SearchSelectOption[]
  isWarehouseLoading: boolean
  isWarehouseError: boolean
  from: string
  to: string
  isRangeReversed: boolean
  rangeNotice: string
  statusChips: readonly PurchaseOrderStatusChip[]
  isOverdueOnly: boolean
  sort: string
  sortOptions: readonly SelectOption<string>[]
  isSearching: boolean
  onKeywordChange: (keyword: string) => void
  onSearch: () => void
  onVendorChange: (vendor: string) => void
  onWarehouseChange: (warehouse: string) => void
  onFromChange: (from: string) => void
  onToChange: (to: string) => void
  onStatusToggle: (status: PurchaseOrderStatus) => void
  onOverdueClear: () => void
  onSortChange: (sort: string) => void
  onReset: () => void
}

export function PurchaseOrderFilterBar({
  keyword,
  vendor,
  vendorOptions,
  isVendorLoading,
  isVendorError,
  warehouse,
  warehouseOptions,
  isWarehouseLoading,
  isWarehouseError,
  from,
  to,
  isRangeReversed,
  rangeNotice,
  statusChips,
  isOverdueOnly,
  sort,
  sortOptions,
  isSearching,
  onKeywordChange,
  onSearch,
  onVendorChange,
  onWarehouseChange,
  onFromChange,
  onToChange,
  onStatusToggle,
  onOverdueClear,
  onSortChange,
  onReset,
}: PurchaseOrderFilterBarProps) {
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
            aria-label="PO 번호 또는 공급사명 검색"
            placeholder="PO 번호 또는 공급사명"
            maxLength={PURCHASE_ORDER_KEYWORD_MAX_LENGTH}
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={isSearching}>
          검색
        </Button>
        <SearchSelect
          aria-label="공급사"
          className={styles.select}
          options={vendorOptions}
          value={vendor}
          onValueChange={onVendorChange}
          searchPlaceholder="공급사명 또는 코드 검색"
          emptyText="일치하는 공급사가 없습니다"
          footerNote="거래 중단 공급사의 지난 주문도 조회됩니다"
          isLoading={isVendorLoading}
          isError={isVendorError}
        />
        <SearchSelect
          aria-label="납품 창고"
          className={styles.select}
          options={warehouseOptions}
          value={warehouse}
          onValueChange={onWarehouseChange}
          searchPlaceholder="창고명 검색"
          emptyText="일치하는 창고가 없습니다"
          footerNote="비활성 창고의 지난 주문도 조회됩니다"
          isLoading={isWarehouseLoading}
          isError={isWarehouseError}
        />
        <div className={styles.period}>
          <span className={styles.label}>등록일</span>
          <input
            type="date"
            aria-label="시작일"
            className={clsx(styles.date, isRangeReversed && styles.dateInvalid)}
            value={from}
            onChange={(event) => onFromChange(event.target.value)}
          />
          <span className={styles.label} aria-hidden>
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
          {isOverdueOnly && (
            <button type="button" className={styles.overdueChip} onClick={onOverdueClear}>
              지연만
              <X className={styles.chipIcon} aria-label="지연 필터 해제" />
            </button>
          )}
        </div>
        {rangeNotice && (
          <p
            className={clsx(styles.notice, isRangeReversed && styles.noticeDanger)}
            role={isRangeReversed ? 'alert' : 'status'}
          >
            {rangeNotice}
          </p>
        )}
        <Select
          aria-label="정렬"
          className={styles.sort}
          options={sortOptions}
          value={sort}
          onValueChange={onSortChange}
        />
      </div>
    </form>
  )
}
