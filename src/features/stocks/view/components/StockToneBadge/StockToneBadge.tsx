import clsx from 'clsx'
import {
  STOCK_MOVEMENT_TYPE,
  STOCK_STATUS,
  type StockMovementType,
  type StockStatus,
} from '@/features/stocks/model/stock.constants'
import styles from './StockToneBadge.module.css'

type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'violet'

// 재고 상태: 정상 회색,부족 주황,없음 빨강,과잉 남색
const STATUS_TONE: Record<StockStatus, Tone> = {
  [STOCK_STATUS.NORMAL]: 'neutral',
  [STOCK_STATUS.LOW]: 'warning',
  [STOCK_STATUS.OUT_OF_STOCK]: 'danger',
  [STOCK_STATUS.OVERSTOCK]: 'primary',
}

// 이동 유형: 입고 남색,출고 회색,현장 출고 보라,조정 빨강
const MOVEMENT_TONE: Record<StockMovementType, Tone> = {
  [STOCK_MOVEMENT_TYPE.INBOUND]: 'primary',
  [STOCK_MOVEMENT_TYPE.OUTBOUND]: 'neutral',
  [STOCK_MOVEMENT_TYPE.FIELD_OUTBOUND]: 'violet',
  [STOCK_MOVEMENT_TYPE.ADJUST]: 'danger',
}

type StockToneBadgeProps =
  | { kind: 'status'; value: StockStatus; label: string }
  | { kind: 'movement'; value: StockMovementType; label: string }
  // 사유처럼 색을 직접 정하는 배지
  | { kind: 'tone'; tone: Tone; label: string }

function toneOf(props: StockToneBadgeProps): Tone {
  if (props.kind === 'status') return STATUS_TONE[props.value]
  if (props.kind === 'tone') return props.tone
  return MOVEMENT_TONE[props.value]
}

export function StockToneBadge(props: StockToneBadgeProps) {
  return <span className={clsx(styles.badge, styles[toneOf(props)])}>{props.label}</span>
}
