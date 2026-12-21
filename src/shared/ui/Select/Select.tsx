import { Select as BaseSelect } from '@base-ui/react/select'
import clsx from 'clsx'
import { Check, ChevronDown } from 'lucide-react'
import styles from './Select.module.css'

export type SelectOption<T extends string> = {
  value: T
  label: string
}

type SelectProps<T extends string> = {
  options: readonly SelectOption<T>[]
  value: T
  onValueChange: (value: T) => void
  // FormField의 label과 연결할 때 쓴다. 없으면 aria-label만
  id?: string
  'aria-label'?: string
  isInvalid?: boolean
  size?: 'md' | 'lg'
  disabled?: boolean
  title?: string
  className?: string
}

// Base UI Select 래퍼. 선택지는 value&label 배열로 받고, 값은 문자열로 다룬다
export function Select<T extends string>({
  options,
  value,
  onValueChange,
  id,
  'aria-label': ariaLabel,
  isInvalid = false,
  size = 'md',
  disabled,
  title,
  className,
}: SelectProps<T>) {
  // 2. 계산값
  const items = options.map((option) => ({ value: option.value, label: option.label }))

  // 3. 핸들러
  const handleValueChange = (next: T | null) => {
    if (next !== null) onValueChange(next)
  }

  // 5. JSX
  return (
    <BaseSelect.Root
      items={items}
      value={value}
      onValueChange={handleValueChange}
      disabled={disabled}
    >
      <BaseSelect.Trigger
        id={id}
        className={clsx(styles.trigger, styles[size], isInvalid && styles.invalid, className)}
        aria-label={ariaLabel}
        aria-invalid={isInvalid}
        title={title}
      >
        <BaseSelect.Value className={styles.value} />
        <BaseSelect.Icon className={styles.icon}>
          <ChevronDown aria-hidden />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          className={styles.positioner}
          sideOffset={4}
          alignItemWithTrigger={false}
        >
          <BaseSelect.Popup className={styles.popup}>
            <BaseSelect.List className={styles.list}>
              {options.map((option) => (
                <BaseSelect.Item key={option.value} value={option.value} className={styles.item}>
                  <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator className={styles.indicator}>
                    <Check aria-hidden />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  )
}
