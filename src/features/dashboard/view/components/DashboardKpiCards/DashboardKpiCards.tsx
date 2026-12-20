import clsx from 'clsx'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { DashboardKpiCard } from '@/features/dashboard/viewmodel/useHqDashboardViewModel'
import styles from './DashboardKpiCards.module.css'

type DashboardKpiCardsProps = {
  cards: readonly DashboardKpiCard[]
  isLoading: boolean
}

const FLAG_LABEL = {
  warning: '확인 필요 (처리 대기)',
  danger: '확인 필요 (문제 발생)',
} as const

// KPI 8개 (4 × 2). 누르면 해당 목록으로 이동
export function DashboardKpiCards({ cards, isLoading }: DashboardKpiCardsProps) {
  return (
    <section className={styles.grid} aria-label="요약 지표" aria-busy={isLoading}>
      {cards.map((card) => (
        <Link key={card.key} to={card.href} className={styles.card}>
          <span className={styles.label}>
            {card.label}
            {card.flagTone && (
              <span
                role="img"
                aria-label={FLAG_LABEL[card.flagTone]}
                className={clsx(styles.dot, styles[card.flagTone])}
              />
            )}
          </span>
          <span className={styles.valueLine}>
            <span className={styles.value}>{card.valueText}</span>
            {!card.isUnavailable && <span className={styles.unit}>{card.unit}</span>}
            {card.extraText && <span className={styles.extra}>{card.extraText}</span>}
          </span>
          <span className={clsx(styles.formula, card.isUnavailable && styles.unavailable)}>
            {card.isUnavailable ? '불러오지 못했습니다' : card.formula}
          </span>
          <span className={styles.link}>
            {card.linkText}
            <ChevronRight className={styles.linkIcon} aria-hidden />
          </span>
        </Link>
      ))}
    </section>
  )
}
