import type { ComponentProps } from 'react'
import { LoaderCircle } from 'lucide-react'
import clsx from 'clsx'
import styles from './Button.module.css'

type ButtonProps = ComponentProps<'button'> & {
  // 컨벤션 "button에는 type 필수"를 타입으로 강제한다
  type: 'button' | 'submit'
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'md' | 'lg'
  isLoading?: boolean
  isFullWidth?: boolean
}

export function Button({
  type,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isFullWidth = false,
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(
        styles.button,
        styles[variant],
        styles[size],
        isFullWidth && styles.fullWidth,
        className,
      )}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      {...rest}
    >
      {isLoading && <LoaderCircle className={styles.spinner} aria-hidden />}
      {children}
    </button>
  )
}
