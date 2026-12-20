import { TrendingUp } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ActivityBar } from '@/features/dashboard/viewmodel/useHqDashboardViewModel'
import { ErrorState } from '@/shared/ui'
import styles from './RecentActivityCard.module.css'

type RecentActivityCardProps = {
  bars: readonly ActivityBar[]
  totalText: string
  inboundTotalText: string
  outboundTotalText: string
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}

// 차트 색은 SVG 속성이라 CSS 변수를 그대로 넘긴다
const INBOUND_COLOR = 'var(--color-primary)'
const OUTBOUND_COLOR = 'var(--color-text-disabled)'
const AXIS_COLOR = 'var(--color-text-muted)'
const GRID_COLOR = 'var(--color-bg)'

type ActivityTooltipProps = {
  active?: boolean
  payload?: readonly { payload?: unknown }[]
}

function ActivityTooltip({ active, payload }: ActivityTooltipProps) {
  const bar = payload?.[0]?.payload as ActivityBar | undefined
  if (!active || !bar) return null
  return (
    <div className={styles.tooltip}>
      <span className={styles.tooltipDate}>{bar.date}</span>
      <span>입고 {bar.inbound}건</span>
      <span>출고 {bar.outbound}건</span>
    </div>
  )
}

// 최근 7일 본사 권역 창고 입고(PO), 출고(SO) 주문 건수
export function RecentActivityCard({
  bars,
  totalText,
  inboundTotalText,
  outboundTotalText,
  isLoading,
  isError,
  onRetry,
}: RecentActivityCardProps) {
  return (
    <section className={styles.card} aria-labelledby="dashboard-activity">
      <div className={styles.header}>
        <TrendingUp className={styles.headerIcon} aria-hidden />
        <h2 id="dashboard-activity" className={styles.title}>
          최근 7일 활동
        </h2>
        <span className={styles.caption}>본사 입출고 주문 건수</span>
      </div>

      {isError ? (
        <div className={styles.body}>
          <ErrorState message="최근 7일 활동을 불러오지 못했습니다." onRetry={onRetry} />
        </div>
      ) : (
        <div className={styles.body} aria-busy={isLoading}>
          <div className={styles.summary}>
            <strong className={styles.total}>{totalText}</strong>
            <span className={styles.unit}>건</span>
            <span className={styles.legend}>
              <span className={styles.legendItem}>
                <span className={styles.swatchInbound} aria-hidden />
                입고
              </span>
              <span className={styles.legendItem}>
                <span className={styles.swatchOutbound} aria-hidden />
                출고
              </span>
            </span>
          </div>
          <div
            className={styles.chart}
            role="img"
            aria-label={`최근 7일 일별 입고, 출고 주문 건수. 입고 ${inboundTotalText}건, 출고 ${outboundTotalText}건`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...bars]} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID_COLOR} />
                <XAxis
                  dataKey="dayLabel"
                  tickLine={false}
                  axisLine={{ stroke: 'var(--color-border)' }}
                  tick={{ fill: AXIS_COLOR, fontSize: 12 }}
                />
                <YAxis hide allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'var(--color-bg-subtle)' }}
                  content={(props) => <ActivityTooltip {...props} />}
                />
                <Bar dataKey="inbound" name="입고" fill={INBOUND_COLOR} maxBarSize={20} />
                <Bar dataKey="outbound" name="출고" fill={OUTBOUND_COLOR} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statLabel}>입고</span>
              <strong className={styles.statValue}>{inboundTotalText}</strong>
            </div>
            <div className={styles.stat}>
              <span className={styles.statLabel}>출고</span>
              <strong className={styles.statValue}>{outboundTotalText}</strong>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
