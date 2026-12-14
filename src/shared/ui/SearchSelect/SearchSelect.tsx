import { Combobox } from '@base-ui/react/combobox'
import clsx from 'clsx'
import { Check, ChevronDown, Search } from 'lucide-react'
import styles from './SearchSelect.module.css'

export type SearchSelectOption = {
  value: string
  label: string
  // 같은 group끼리 모아 제목을 붙인다 (예: 권역,지점). 없으면 맨 위 제목 없는 묶음
  group?: string
  // 고를 수는 있지만 흐리게 + 비활성으로 표시하고 묶음 맨 아래로 보낸다 (예: 거래 중단 공급사)
  isInactive?: boolean
  // 이름 옆에 작게 보이고 검색에도 쓰인다 (예: 공급사 코드)
  subLabel?: string
}

type OptionGroup = {
  value: string
  items: SearchSelectOption[]
}

type SearchSelectProps = {
  options: readonly SearchSelectOption[]
  value: string
  onValueChange: (value: string) => void
  id?: string
  'aria-label'?: string
  // 검색 칸 안내 문구 (예: 창고명 검색)
  searchPlaceholder?: string
  // 검색 결과가 없을 때 문구 (예: 일치하는 창고가 없습니다)
  emptyText?: string
  // 목록 아래 작은 안내 (예: 비활성 창고는 표시되지 않습니다)
  footerNote?: string
  isLoading?: boolean
  isError?: boolean
  isInvalid?: boolean
  disabled?: boolean
  className?: string
}

const NO_GROUP = ''

// 이름 부분 검색 (subLabel이 있으면 함께)
const matchesQuery = (option: SearchSelectOption, query: string) => {
  const keyword = query.trim().toLowerCase()
  if (!keyword) return true
  const text = `${option.label} ${option.subLabel ?? ''}`.toLowerCase()
  return option.value !== '' && text.includes(keyword)
}

// 제목 없는 묶음('전체' 등)을 맨 앞에, 그 뒤로 group이 처음 나온 순서대로. 묶음 안에서는 활성 → 비활성
const toGroups = (options: readonly SearchSelectOption[]): OptionGroup[] => {
  const groups = new Map<string, SearchSelectOption[]>([[NO_GROUP, []]])
  options.forEach((option) => {
    const key = option.group ?? NO_GROUP
    groups.set(key, [...(groups.get(key) ?? []), option])
  })
  return [...groups]
    .map(([value, items]) => ({
      value,
      items: [
        ...items.filter((item) => !item.isInactive),
        ...items.filter((item) => item.isInactive),
      ],
    }))
    .filter((group) => group.items.length > 0)
}

// Base UI Combobox 래퍼. 닫혀 있을 때는 Select와 같은 모양이고, 열면 위에 검색 칸이 있다.
// 선택지가 바뀔 수 있는 필터(권역/지점 창고 · 공급사)에 쓰고, 값이 고정된 필터는 Select를 쓴다
export function SearchSelect({
  options,
  value,
  onValueChange,
  id,
  'aria-label': ariaLabel,
  searchPlaceholder = '검색',
  emptyText = '일치하는 항목이 없습니다',
  footerNote,
  isLoading = false,
  isError = false,
  isInvalid = false,
  disabled,
  className,
}: SearchSelectProps) {
  // 2. 계산값
  const groups = toGroups(options)
  const selected = options.find((option) => option.value === value) ?? null
  const statusText = isLoading ? '불러오는 중…' : isError ? '목록을 불러오지 못했습니다' : ''

  // 3. 핸들러
  const handleValueChange = (next: SearchSelectOption | null) => {
    // 이미 고른 항목을 다시 눌러도 선택이 풀리지 않게 null은 무시한다
    if (next) onValueChange(next.value)
  }

  // 5. JSX
  return (
    <Combobox.Root
      items={groups}
      value={selected}
      onValueChange={handleValueChange}
      isItemEqualToValue={(item, current) => item.value === current.value}
      itemToStringLabel={(item) => item.label}
      filter={matchesQuery}
      disabled={disabled}
      // 검색하면 첫 결과가 하이라이트되어 Enter로 바로 고를 수 있다
      autoHighlight
    >
      <Combobox.Trigger
        id={id}
        className={clsx(
          styles.trigger,
          !value && styles.placeholder,
          isInvalid && styles.invalid,
          className,
        )}
        aria-label={ariaLabel}
        aria-invalid={isInvalid}
      >
        <span className={styles.value}>
          <Combobox.Value />
        </span>
        <Combobox.Icon className={styles.icon}>
          <ChevronDown aria-hidden />
        </Combobox.Icon>
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner className={styles.positioner} align="start" sideOffset={6}>
          <Combobox.Popup className={styles.popup} aria-label={ariaLabel}>
            <div className={styles.searchBox}>
              <Search className={styles.searchIcon} aria-hidden />
              <Combobox.Input className={styles.searchInput} placeholder={searchPlaceholder} />
            </div>
            {statusText ? (
              <p className={styles.message} role="status">
                {statusText}
              </p>
            ) : (
              <>
                <Combobox.Empty className={styles.empty}>{emptyText}</Combobox.Empty>
                <Combobox.List className={styles.list}>
                  {(group: OptionGroup) => (
                    <Combobox.Group key={group.value || 'none'} items={group.items}>
                      {group.value && (
                        <Combobox.GroupLabel className={styles.groupLabel}>
                          {group.value}
                        </Combobox.GroupLabel>
                      )}
                      <Combobox.Collection>
                        {(option: SearchSelectOption) => (
                          <Combobox.Item
                            key={option.value}
                            value={option}
                            className={clsx(styles.item, option.isInactive && styles.inactive)}
                          >
                            <span className={styles.itemLabel}>{option.label}</span>
                            {option.subLabel && (
                              <span className={styles.subLabel}>{option.subLabel}</span>
                            )}
                            {option.isInactive && (
                              <span className={styles.inactiveTag}>비활성</span>
                            )}
                            <Combobox.ItemIndicator className={styles.indicator}>
                              <Check aria-hidden />
                            </Combobox.ItemIndicator>
                          </Combobox.Item>
                        )}
                      </Combobox.Collection>
                    </Combobox.Group>
                  )}
                </Combobox.List>
              </>
            )}
            {footerNote && <p className={styles.footerNote}>{footerNote}</p>}
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}
