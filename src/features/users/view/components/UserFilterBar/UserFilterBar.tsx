import { RotateCcw, Search } from 'lucide-react'
import type { FormEvent } from 'react'
import { USER_KEYWORD_MAX_LENGTH } from '@/features/users/model/user.constants'
import {
  Button,
  SearchSelect,
  type SearchSelectOption,
  Select,
  type SelectOption,
} from '@/shared/ui'
import styles from './UserFilterBar.module.css'

type UserFilterBarProps = {
  keyword: string
  role: string
  roleOptions: readonly SelectOption<string>[]
  tenancy: string
  tenancyOptions: readonly SearchSelectOption[]
  isTenancyLoading: boolean
  isTenancyError: boolean
  status: string
  statusOptions: readonly SelectOption<string>[]
  isSearching: boolean
  onKeywordChange: (keyword: string) => void
  onSearch: () => void
  onRoleChange: (role: string) => void
  onTenancyChange: (tenancy: string) => void
  onStatusChange: (status: string) => void
  onReset: () => void
}

export function UserFilterBar({
  keyword,
  role,
  roleOptions,
  tenancy,
  tenancyOptions,
  isTenancyLoading,
  isTenancyError,
  status,
  statusOptions,
  isSearching,
  onKeywordChange,
  onSearch,
  onRoleChange,
  onTenancyChange,
  onStatusChange,
  onReset,
}: UserFilterBarProps) {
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
          aria-label="이름 또는 사번 검색"
          placeholder="이름 또는 사번으로 검색"
          maxLength={USER_KEYWORD_MAX_LENGTH}
          value={keyword}
          onChange={(event) => onKeywordChange(event.target.value)}
        />
      </div>
      <Button type="submit" disabled={isSearching}>
        검색
      </Button>
      <Select
        aria-label="권한"
        className={styles.role}
        options={roleOptions}
        value={role}
        onValueChange={onRoleChange}
      />
      {/* 지점이 많아 이름으로 찾을 수 있게 SearchSelect */}
      <SearchSelect
        aria-label="소속"
        className={styles.tenancy}
        options={tenancyOptions}
        value={tenancy}
        onValueChange={onTenancyChange}
        searchPlaceholder="소속명 검색"
        emptyText="일치하는 소속이 없습니다"
        isLoading={isTenancyLoading}
        isError={isTenancyError}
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
        필터 초기화
      </Button>
    </form>
  )
}
