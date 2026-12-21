import { useId, useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import clsx from 'clsx'
import styles from './TextField.module.css'

type TextFieldProps = Omit<ComponentProps<'input'>, 'size'> & {
  label: string
  error?: string
  hint?: string
  hintTone?: 'muted' | 'success'
  size?: 'md' | 'lg'
  /** 메시지가 없어도 한 줄 자리를 비워 둔다. 오류가 나타나도 아래 요소가 밀리지 않는다 */
  shouldReserveMessage?: boolean
}

export function TextField({
  label,
  error,
  hint,
  hintTone = 'muted',
  size = 'md',
  shouldReserveMessage = false,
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
  const messageId = `${inputId}-message`
  const hasMessage = Boolean(error || hint)
  const isPassword = type === 'password'
  const inputType = isPassword && isVisible ? 'text' : type

  // 에러가 있으면 에러, 없으면 안내 문구
  const message = error ? (
    <p id={messageId} className={styles.error} role="alert">
      {error}
    </p>
  ) : (
    hint && (
      <p id={messageId} className={clsx(styles.hint, hintTone === 'success' && styles.hintSuccess)}>
        {hint}
      </p>
    )
  )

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
          aria-describedby={hasMessage ? messageId : undefined}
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
      {shouldReserveMessage ? <div className={styles.messageSlot}>{message}</div> : message}
    </div>
  )
}
