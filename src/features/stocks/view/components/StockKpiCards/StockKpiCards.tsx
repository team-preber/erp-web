import clsx from 'clsx'
import type { StockStatus } from '@/features/stocks/model/stock.constants'
import type { StockKpiCard } from '@/features/stocks/viewmodel/useStockListViewModel'
import styles from './StockKpiCards.module.css'

type StockKpiCardsProps = {
  cards: readonly StockKpiCard[]
  onToggleFilter: (status: StockStatus) => void
}

// 상단 KPI 4개. 부족,없음 카드는 눌러서 상태 필터를 켜고 끈다
export function StockKpiCards({ cards, onToggleFilter }: StockKpiCardsProps) {
  return (
    <section className={styles.grid} aria-label="재고 요약">
      {cards.map((card) => {
        const content = (
          <>
            <span className={styles.label}>{card.label}</span>
            <span className={styles.valueLine}>
              <span className={clsx(styles.value, styles[card.tone])}>{card.valueText}</span>
              <span className={styles.unit}>건</span>
            </span>
            <span className={styles.sub}>{card.sub}</span>
          </>
        )
        const { filterStatus } = card
        if (filterStatus === null) {
          return (
            <div key={card.key} className={styles.card}>
              {content}
            </div>
          )
        }
        return (
          <button
            key={card.key}
            type="button"
            className={clsx(styles.card, styles.clickable, card.isPressed && styles.pressed)}
            aria-pressed={card.isPressed}
            title={card.isPressed ? '상태 필터 해제' : `${card.label}만 보기`}
            onClick={() => onToggleFilter(filterStatus)}
          >
            {content}
          </button>
        )
      })}
    </section>
  )
}
