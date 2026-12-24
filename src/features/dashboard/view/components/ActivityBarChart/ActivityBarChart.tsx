import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { ActivityBar } from '@/features/dashboard/viewmodel/useHqDashboardViewModel'
import styles from './ActivityBarChart.module.css'

type ActivityBarChartProps = {
  bars: readonly ActivityBar[]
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

// 최근 7일 활동 막대그래프. recharts는 이 파일에서만 import한다
export function ActivityBarChart({ bars }: ActivityBarChartProps) {
  return (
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
  )
}
