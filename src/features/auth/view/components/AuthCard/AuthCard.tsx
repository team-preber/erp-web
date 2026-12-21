import type { ReactNode } from 'react'
import styles from './AuthCard.module.css'

type AuthCardProps = {
  children: ReactNode
}

export function AuthCard({ children }: AuthCardProps) {
  return (
    <main className={styles.page}>
      <div className={styles.card}>{children}</div>
      <p className={styles.copyright}>© HYUNDAI PartsEver. All rights reserved.</p>
    </main>
  )
}
