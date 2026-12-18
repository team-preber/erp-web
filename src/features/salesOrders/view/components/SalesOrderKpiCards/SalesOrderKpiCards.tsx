import clsx from 'clsx'
import type { SalesOrderKpiCard } from '@/features/salesOrders/viewmodel/salesOrderListShared'
import styles from './SalesOrderKpiCards.module.css'

type SalesOrderKpiCardsProps = {
  cards: readonly SalesOrderKpiCard[]
  onPress: (key: SalesOrderKpiCard['key']) => void
}

// 상단 KPI (지점 3개, 본사 4개). 누르면 상태 필터가 바로 바뀐다
export function SalesOrderKpiCards({ cards, onPress }: SalesOrderKpiCardsProps) {
  return (
    <section className={styles.grid} aria-label="발주 요청 요약">
      {cards.map((card) => (
        <button
          key={card.key}
          type="button"
          className={clsx(
            styles.card,
            card.isFlagged && styles.flaggedBorder,
            card.isFlagged && styles[card.flagTone],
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
          {card.sub && <span className={styles.sub}>{card.sub}</span>}
        </button>
      ))}
    </section>
  )
}
