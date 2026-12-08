import { useId, useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import clsx from 'clsx'
import styles from './TextField.module.css'

type TextFieldProps = Omit<ComponentProps<'input'>, 'size'> & {
  label: string
  error?: string
  size?: 'md' | 'lg'
}

export function TextField({
  label,
  error,
  size = 'md',
  id,
  type,
  className,
  ...rest
}: TextFieldProps) {
  // 1. 훅
  const generatedId = useId()
  const [isVisible, setIsVisible] = useState(false)

  // 2. 계산값
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const isPassword = type === 'password'
  const inputType = isPassword && isVisible ? 'text' : type

  // 5. JSX
  return (
    <div className={clsx(styles.field, className)}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <div className={styles.control}>
        <input
          id={inputId}
          type={inputType}
          className={clsx(styles.input, styles[size], isPassword && styles.hasToggle)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            className={styles.toggle}
            aria-label={isVisible ? '비밀번호 숨기기' : '비밀번호 보기'}
            aria-pressed={isVisible}
            onClick={() => setIsVisible((prev) => !prev)}
          >
            {isVisible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
