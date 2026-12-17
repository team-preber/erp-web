import clsx from 'clsx'
import type { BranchSalesOrderKpiCard } from '@/features/salesOrders/viewmodel/useBranchSalesOrderListViewModel'
import styles from './BranchSalesOrderKpiCards.module.css'

type BranchSalesOrderKpiCardsProps = {
  cards: readonly BranchSalesOrderKpiCard[]
  onPress: (key: BranchSalesOrderKpiCard['key']) => void
}

// 상단 KPI 3개. 누르면 상태 필터가 바로 바뀐다
export function BranchSalesOrderKpiCards({ cards, onPress }: BranchSalesOrderKpiCardsProps) {
  return (
    <section className={styles.grid} aria-label="발주 요청 요약">
      {cards.map((card) => (
        <button
          key={card.key}
          type="button"
          className={clsx(
            styles.card,
            card.isFlagged && styles.flaggedBorder,
            card.isPressed && styles.pressed,
          )}
          aria-pressed={card.key === 'active' ? undefined : card.isPressed}
          title={
            card.key === 'active'
              ? '처음 조건으로'
              : card.isPressed
                ? '상태 필터 해제'
                : `${card.label}만 보기`
          }
          onClick={() => onPress(card.key)}
        >
          <span className={styles.label}>
            {card.label}
            {card.isFlagged && <span className={styles.flag}>확인 필요</span>}
          </span>
          <span className={styles.valueLine}>
            <span className={clsx(styles.value, card.isFlagged && styles.flagged)}>
              {card.valueText}
            </span>
            <span className={styles.unit}>건</span>
          </span>
          <span className={styles.sub}>{card.sub}</span>
        </button>
      ))}
    </section>
  )
}
