import clsx from 'clsx'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { BranchKpiCard } from '@/features/dashboard/viewmodel/useBranchDashboardViewModel'
import styles from './BranchKpiCards.module.css'

type BranchKpiCardsProps = {
  cards: readonly BranchKpiCard[]
}

// 상단 KPI 5개. 누르면 관련 목록 화면으로 이동
export function BranchKpiCards({ cards }: BranchKpiCardsProps) {
  return (
    <section className={styles.grid} aria-label="지점 KPI">
      {cards.map((card) => (
        <Link
          key={card.key}
          to={card.href}
          className={clsx(styles.card, card.isHighlighted && styles[card.tone])}
        >
          <span className={styles.label}>{card.label}</span>
          <span className={styles.valueLine}>
            <span className={styles.value}>{card.valueText}</span>
            <span className={styles.unit}>{card.unit}</span>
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
