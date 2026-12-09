import { RotateCcw, Search } from 'lucide-react'
import type { FormEvent } from 'react'
import {
  WAREHOUSE_KEYWORD_MAX_LENGTH,
  type WarehouseStatusFilter,
  type WarehouseTypeFilter,
} from '@/features/warehouses/model/warehouse.constants'
import { Button, Select, type SelectOption } from '@/shared/ui'
import styles from './WarehouseFilterBar.module.css'

type WarehouseFilterBarProps = {
  keyword: string
  type: WarehouseTypeFilter
  typeOptions: readonly SelectOption<WarehouseTypeFilter>[]
  status: WarehouseStatusFilter
  statusOptions: readonly SelectOption<WarehouseStatusFilter>[]
  isSearching: boolean
  onKeywordChange: (keyword: string) => void
  onSearch: () => void
  onTypeChange: (type: WarehouseTypeFilter) => void
  onStatusChange: (status: WarehouseStatusFilter) => void
  onReset: () => void
}

export function WarehouseFilterBar({
  keyword,
  type,
  typeOptions,
  status,
  statusOptions,
  isSearching,
  onKeywordChange,
  onSearch,
  onTypeChange,
  onStatusChange,
  onReset,
}: WarehouseFilterBarProps) {
  // 3. 핸들러
  // form submit으로 검색 버튼 클릭과 검색어 Enter를 함께 처리한다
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
          aria-label="창고명 또는 코드 검색"
          placeholder="창고명 또는 코드로 검색"
          maxLength={WAREHOUSE_KEYWORD_MAX_LENGTH}
          value={keyword}
          onChange={(event) => onKeywordChange(event.target.value)}
        />
      </div>
      <Button type="submit" disabled={isSearching}>
        검색
      </Button>
      <Select
        aria-label="유형"
        className={styles.type}
        options={typeOptions}
        value={type}
        onValueChange={onTypeChange}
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
