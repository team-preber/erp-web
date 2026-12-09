import clsx from 'clsx'
import type { ComponentProps, ReactNode } from 'react'
import styles from './InputBox.module.css'

type InputBoxProps = Omit<ComponentProps<'input'>, 'size' | 'prefix'> & {
  /** 입력 앞에 붙는 표시 (예: ₩) */
  prefix?: ReactNode
  /** 입력 뒤 회색 칸에 붙는 표시 (예: 단위) */
  suffix?: ReactNode
  isInvalid?: boolean
  isMonospace?: boolean
  align?: 'left' | 'right'
}

/** 앞뒤 붙임을 넣을 수 있는 한 줄 입력 (높이 44). FormField 안에 넣어 쓴다 */
export function InputBox({
  prefix,
  suffix,
  isInvalid = false,
  isMonospace = false,
  align = 'left',
  className,
  disabled,
  readOnly,
  ...rest
}: InputBoxProps) {
  return (
    <div
      className={clsx(
        styles.box,
        isInvalid && styles.invalid,
        (disabled || readOnly) && styles.locked,
        className,
      )}
    >
      {prefix && <span className={styles.prefix}>{prefix}</span>}
      <input
        className={clsx(
          styles.input,
          isMonospace && styles.monospace,
          align === 'right' && styles.right,
        )}
        aria-invalid={isInvalid}
        disabled={disabled}
        readOnly={readOnly}
        {...rest}
      />
      {suffix && <span className={styles.suffix}>{suffix}</span>}
    </div>
  )
}
