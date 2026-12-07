import { useId, type ComponentProps } from 'react'
import clsx from 'clsx'
import styles from './TextField.module.css'

type TextFieldProps = Omit<ComponentProps<'input'>, 'size'> & {
  label: string
  error?: string
  size?: 'md' | 'lg'
}

export function TextField({ label, error, size = 'md', id, className, ...rest }: TextFieldProps) {
  // 1. 훅
  const generatedId = useId()

  // 2. 계산값
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`

  // 5. JSX
  return (
    <div className={clsx(styles.field, className)}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <input
        id={inputId}
        className={clsx(styles.input, styles[size])}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      />
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
