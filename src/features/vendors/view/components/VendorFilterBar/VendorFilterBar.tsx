import { RotateCcw, Search } from 'lucide-react'
import type { FormEvent } from 'react'
import {
  VENDOR_KEYWORD_MAX_LENGTH,
  type VendorStatusFilter,
} from '@/features/vendors/model/vendor.constants'
import { Button, Select, type SelectOption } from '@/shared/ui'
import styles from './VendorFilterBar.module.css'

type VendorFilterBarProps = {
  keyword: string
  category: string
  categoryOptions: readonly SelectOption<string>[]
  status: VendorStatusFilter
  statusOptions: readonly SelectOption<VendorStatusFilter>[]
  isSearching: boolean
  onKeywordChange: (keyword: string) => void
  onSearch: () => void
  onCategoryChange: (category: string) => void
  onStatusChange: (status: VendorStatusFilter) => void
  onReset: () => void
}

export function VendorFilterBar({
  keyword,
  category,
  categoryOptions,
  status,
  statusOptions,
  isSearching,
  onKeywordChange,
  onSearch,
  onCategoryChange,
  onStatusChange,
  onReset,
}: VendorFilterBarProps) {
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
          aria-label="공급사명, 코드, 담당자 검색"
          placeholder="공급사명, 코드, 담당자로 검색"
          maxLength={VENDOR_KEYWORD_MAX_LENGTH}
          value={keyword}
          onChange={(event) => onKeywordChange(event.target.value)}
        />
      </div>
      <Button type="submit" disabled={isSearching}>
        검색
      </Button>
      <Select
        aria-label="담당 부품 영역"
        className={styles.category}
        options={categoryOptions}
        value={category}
        onValueChange={onCategoryChange}
      />
      <Select
        aria-label="상태"
        className={styles.status}
        options={statusOptions}
        value={status}
        onValueChange={onStatusChange}
      />
      <Button type="button" variant="secondary" onClick={onReset}>
        <RotateCcw className={styles.resetIcon} aria-hidden />
        초기화
      </Button>
    </form>
  )
}
