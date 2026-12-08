import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import styles from './SegmentedControl.module.css'

type SegmentedOption<T extends string> = {
  value: T
  label: string
}

type SegmentedControlProps<T extends string> = {
  options: readonly SegmentedOption<T>[]
  value: T
  onValueChange: (value: T) => void
  'aria-label': string
  disabled?: boolean
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onValueChange,
  'aria-label': ariaLabel,
  disabled,
}: SegmentedControlProps<T>) {
  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
      aria-label={ariaLabel}
      disabled={disabled}
      className={styles.group}
    >
      {options.map((option) => (
        <Radio.Root key={option.value} value={option.value} className={styles.item}>
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}
