import clsx from 'clsx'
import type { ComponentProps } from 'react'
import styles from './TextArea.module.css'

type TextAreaProps = ComponentProps<'textarea'> & {
  isInvalid?: boolean
}

// 여러줄 입력. FormField 안에 넣어 쓴다
export function TextArea({ isInvalid = false, className, ...rest }: TextAreaProps) {
  return (
    <textarea
      className={clsx(styles.textArea, isInvalid && styles.invalid, className)}
      aria-invalid={isInvalid}
      {...rest}
    />
  )
}
