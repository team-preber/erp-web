import clsx from 'clsx'
import type { ReactNode } from 'react'
import styles from './Badge.module.css'

type BadgeProps = {
  tone?: 'neutral' | 'success' | 'primary' | 'outline' | 'warning'
  children: ReactNode
}

export function Badge({ tone = 'neutral', children }: BadgeProps) {
  return <span className={clsx(styles.badge, styles[tone])}>{children}</span>
}
