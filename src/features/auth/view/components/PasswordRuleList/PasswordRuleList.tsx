import { Check, Minus } from 'lucide-react'
import clsx from 'clsx'
import type { PasswordRuleItem } from '@/features/auth/model/auth.types'
import styles from './PasswordRuleList.module.css'

type PasswordRuleListProps = {
  rules: PasswordRuleItem[]
}

export function PasswordRuleList({ rules }: PasswordRuleListProps) {
  return (
    <ul className={styles.list} aria-label="비밀번호 규칙">
      {rules.map((rule) => (
        <li key={rule.id} className={clsx(styles.item, styles[rule.status])}>
          <span className={styles.mark} aria-hidden>
            {rule.status === 'met' ? <Check /> : <Minus />}
          </span>
          {rule.label}
          <span className={styles.srOnly}>{rule.status === 'met' ? ' 충족' : ' 미충족'}</span>
        </li>
      ))}
    </ul>
  )
}
