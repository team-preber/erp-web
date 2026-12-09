import clsx from 'clsx'
import type { ReactNode } from 'react'
import styles from './FormField.module.css'

type FormFieldProps = {
  label: string
  /** 입력 요소의 id. label과 연결한다 */
  htmlFor: string
  isRequired?: boolean
  /** 라벨 오른쪽 끝에 붙는 요소 (예: 자동 생성 체크박스) */
  labelAside?: ReactNode
  /** 라벨 옆의 회색 보조 표시 (예: "(선택)") */
  labelNote?: string
  error?: string
  /** 오류가 없을 때 보이는 문구 */
  hint?: string
  hintTone?: 'muted' | 'success' | 'warning'
  /** 메시지 줄 오른쪽 끝의 글자 수 (예: "12/100") */
  counter?: string
  className?: string
  children: ReactNode
}

/**
 * 라벨 + 입력 + 메시지 한 줄 틀. Select · TextArea · 앞뒤 붙임 입력처럼 TextField로 못 그리는 폼 칸에 쓴다.
 * 메시지 줄은 항상 자리를 잡아 오류가 생겨도 아래 칸이 밀리지 않는다
 */
export function FormField({
  label,
  htmlFor,
  isRequired = false,
  labelAside,
  labelNote,
  error,
  hint,
  hintTone = 'muted',
  counter,
  className,
  children,
}: FormFieldProps) {
  // 2. 계산값
  const messageId = `${htmlFor}-message`
  // 빈 문자열 오류는 '오류 없음'으로 보고 안내 문구를 보여준다
  const message = error || hint

  // 5. JSX
  return (
    <div className={clsx(styles.field, className)}>
      <div className={styles.labelRow}>
        <label htmlFor={htmlFor} className={styles.label}>
          {label}
          {isRequired && (
            <span className={styles.required} aria-hidden>
              *
            </span>
          )}
          {labelNote && <span className={styles.labelNote}>{labelNote}</span>}
        </label>
        {labelAside && <div className={styles.labelAside}>{labelAside}</div>}
      </div>
      {children}
      <div className={styles.messageRow}>
        {message ? (
          <p
            id={messageId}
            className={clsx(styles.message, error ? styles.error : styles[hintTone])}
            role={error ? 'alert' : undefined}
          >
            {message}
          </p>
        ) : null}
        {counter && <span className={styles.counter}>{counter}</span>}
      </div>
    </div>
  )
}
