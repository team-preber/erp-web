import { UserRound } from 'lucide-react'
import type { UserInfoItem } from '@/features/users/viewmodel/useUserDetailViewModel'
import { Badge } from '@/shared/ui'
import styles from './UserProfileCard.module.css'

type UserProfileCardProps = {
  name: string
  statusLabel: string
  statusTone: 'success' | 'neutral' | 'warning'
  meta: UserInfoItem[]
}

// US-03 왼쪽 프로필 카드. 보기 · 수정 모드 모두 같은 모양
export function UserProfileCard({ name, statusLabel, statusTone, meta }: UserProfileCardProps) {
  return (
    <section className={styles.card} aria-label="프로필">
      <span className={styles.avatar} aria-hidden>
        <UserRound />
      </span>
      <p className={styles.name}>{name}</p>
      {statusLabel && <Badge tone={statusTone}>{statusLabel}</Badge>}
      <dl className={styles.meta}>
        {meta.map((item) => (
          <div key={item.label} className={styles.metaRow}>
            <dt className={styles.metaLabel}>{item.label}</dt>
            <dd className={styles.metaValue}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
