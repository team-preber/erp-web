import clsx from 'clsx'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import styles from './StatusMessage.module.css'

type StatusAction = { label: string; to: string } | { label: string; onClick: () => void }

type StatusMessageProps = {
  icon: LucideIcon
  tone?: 'danger' | 'neutral'
  code?: string
  title: string
  description: string
  action?: StatusAction
}

// 403 · 404 · 오류 · 준비 중 화면이 같은 모양을 쓰도록 묶은 틀
export function StatusMessage({
  icon: Icon,
  tone = 'neutral',
  code,
  title,
  description,
  action,
}: StatusMessageProps) {
  return (
    <section className={styles.page}>
      <Icon className={clsx(styles.icon, tone === 'danger' && styles.danger)} aria-hidden />
      {code ? <p className={styles.code}>{code}</p> : null}
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
      {action && 'to' in action ? (
        <Link to={action.to} className={styles.action}>
          {action.label}
        </Link>
      ) : null}
      {action && 'onClick' in action ? (
        <button type="button" className={styles.action} onClick={action.onClick}>
          {action.label}
        </button>
      ) : null}
    </section>
  )
}
