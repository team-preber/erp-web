import clsx from 'clsx'
import type { PurchaseOrderKpiCard } from '@/features/purchaseOrders/viewmodel/usePurchaseOrderListViewModel'
import styles from './PurchaseOrderKpiCards.module.css'

type PurchaseOrderKpiCardsProps = {
  cards: readonly PurchaseOrderKpiCard[]
  onPress: (key: PurchaseOrderKpiCard['key']) => void
}

// 상단 KPI 4개. 누르면 상태 필터가 바로 바뀐다
export function PurchaseOrderKpiCards({ cards, onPress }: PurchaseOrderKpiCardsProps) {
  return (
    <section className={styles.grid} aria-label="구매 주문 요약">
      {cards.map((card) => (
        <button
          key={card.key}
          type="button"
          className={clsx(
            styles.card,
            card.flagTone && styles[`${card.flagTone}Border`],
            card.isPressed && styles.pressed,
          )}
          aria-pressed={card.key === 'total' ? undefined : card.isPressed}
          title={
            card.key === 'total'
              ? '처음 조건으로'
              : card.isPressed
                ? '상태 필터 해제'
                : `${card.label}만 보기`
          }
          onClick={() => onPress(card.key)}
        >
          <span className={styles.label}>
            {card.label}
            {card.flagTone && (
              <span className={clsx(styles.flag, styles[card.flagTone])}>확인 필요</span>
            )}
          </span>
          <span className={styles.valueLine}>
            <span className={clsx(styles.value, card.flagTone && styles[card.flagTone])}>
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
