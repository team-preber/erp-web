import { lazy, Suspense } from 'react'
import { TrendingUp } from 'lucide-react'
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

// 차트 라이브러리(recharts)가 커서 차트를 그릴 때만 받는다
const ActivityBarChart = lazy(() =>
  import('@/features/dashboard/view/components/ActivityBarChart/ActivityBarChart').then(
    (module) => ({ default: module.ActivityBarChart }),
  ),
)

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
            {/* 차트를 받는 동안에도 제목과 합계는 먼저 보인다 */}
            <Suspense fallback={null}>
              <ActivityBarChart bars={bars} />
            </Suspense>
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
