import clsx from 'clsx'
import {
  STOCK_MOVEMENT_TYPE,
  STOCK_STATUS,
  type StockMovementType,
  type StockStatus,
} from '@/features/stocks/model/stock.constants'
import styles from './StockToneBadge.module.css'

type Tone = 'neutral' | 'primary' | 'warning' | 'danger'

// 재고 상태: 정상 회색,부족 주황,없음 빨강,과잉 남색
const STATUS_TONE: Record<StockStatus, Tone> = {
  [STOCK_STATUS.NORMAL]: 'neutral',
  [STOCK_STATUS.LOW]: 'warning',
  [STOCK_STATUS.OUT_OF_STOCK]: 'danger',
  [STOCK_STATUS.OVERSTOCK]: 'primary',
}

// 이동 유형: 입고 남색,출고 회색,조정 주황 (현장 출고는 출고와 같은 색)
const MOVEMENT_TONE: Record<StockMovementType, Tone> = {
  [STOCK_MOVEMENT_TYPE.INBOUND]: 'primary',
  [STOCK_MOVEMENT_TYPE.OUTBOUND]: 'neutral',
  [STOCK_MOVEMENT_TYPE.FIELD_OUTBOUND]: 'neutral',
  [STOCK_MOVEMENT_TYPE.ADJUST]: 'warning',
}

type StockToneBadgeProps =
  | { kind: 'status'; value: StockStatus; label: string }
  | { kind: 'movement'; value: StockMovementType; label: string }

export function StockToneBadge(props: StockToneBadgeProps) {
  const tone = props.kind === 'status' ? STATUS_TONE[props.value] : MOVEMENT_TONE[props.value]
  return <span className={clsx(styles.badge, styles[tone])}>{props.label}</span>
}
