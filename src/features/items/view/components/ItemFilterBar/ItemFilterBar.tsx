import { RotateCcw, Search } from 'lucide-react'
import type { FormEvent } from 'react'
import {
  ITEM_KEYWORD_MAX_LENGTH,
  type ItemStatusFilter,
} from '@/features/items/model/item.constants'
import type { ItemFilterDraft } from '@/features/items/viewmodel/useItemListViewModel'
import { Button, Select, type SelectOption } from '@/shared/ui'
import styles from './ItemFilterBar.module.css'

type ItemFilterBarProps = {
  draft: ItemFilterDraft
  categoryOptions: readonly SelectOption<string>[]
  subCategoryOptions: readonly SelectOption<string>[]
  statusOptions: readonly SelectOption<ItemStatusFilter>[]
  isCategoryDisabled: boolean
  isSubCategoryDisabled: boolean
  subCategoryHint: string
  sortValue: string
  sortOptions: readonly SelectOption<string>[]
  isSearching: boolean
  onKeywordChange: (q: string) => void
  onCategoryChange: (category: string) => void
  onSubCategoryChange: (subCategory: string) => void
  onStatusChange: (status: ItemStatusFilter) => void
  onSearch: () => void
  onSortChange: (sort: string) => void
  onReset: () => void
}

export function ItemFilterBar({
  draft,
  categoryOptions,
  subCategoryOptions,
  statusOptions,
  isCategoryDisabled,
  isSubCategoryDisabled,
  subCategoryHint,
  sortValue,
  sortOptions,
  isSearching,
  onKeywordChange,
  onCategoryChange,
  onSubCategoryChange,
  onStatusChange,
  onSearch,
  onSortChange,
  onReset,
}: ItemFilterBarProps) {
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
          aria-label="부품명 또는 코드 검색"
          placeholder="부품명 또는 코드로 검색"
          maxLength={ITEM_KEYWORD_MAX_LENGTH}
          value={draft.q}
          onChange={(event) => onKeywordChange(event.target.value)}
        />
      </div>
      <Select
        aria-label="대분류"
        className={styles.category}
        options={categoryOptions}
        value={draft.category}
        disabled={isCategoryDisabled}
        onValueChange={onCategoryChange}
      />
      <Select
        aria-label="중분류"
        className={styles.category}
        options={subCategoryOptions}
        value={draft.subCategory}
        disabled={isSubCategoryDisabled}
        title={subCategoryHint}
        onValueChange={onSubCategoryChange}
      />
      <Select
        aria-label="상태"
        className={styles.status}
        options={statusOptions}
        value={draft.status}
        onValueChange={onStatusChange}
      />
      <Button type="submit" disabled={isSearching}>
        검색
      </Button>
      <div className={styles.divider} aria-hidden />
      <Select
        aria-label="정렬"
        className={styles.sort}
        options={sortOptions}
        value={sortValue}
        onValueChange={onSortChange}
      />
      <Button type="button" variant="secondary" onClick={onReset}>
        <RotateCcw className={styles.resetIcon} aria-hidden />
        초기화
      </Button>
    </form>
  )
}
