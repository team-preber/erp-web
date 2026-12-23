import clsx from 'clsx'
import { RotateCw } from 'lucide-react'
import { DashboardKpiCards } from '@/features/dashboard/view/components/DashboardKpiCards/DashboardKpiCards'
import { PendingOrdersPanel } from '@/features/dashboard/view/components/PendingOrdersPanel/PendingOrdersPanel'
import { RecentActivityCard } from '@/features/dashboard/view/components/RecentActivityCard/RecentActivityCard'
import { useHqDashboardViewModel } from '@/features/dashboard/viewmodel/useHqDashboardViewModel'
import { ErrorState } from '@/shared/ui'
import styles from './HqDashboardPage.module.css'

export function HqDashboardPage() {
  const vm = useHqDashboardViewModel()

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>본사 대시보드</h1>
        <div className={styles.refreshGroup}>
          {vm.lastUpdatedText && (
            <span className={styles.updatedAt}>마지막 갱신 {vm.lastUpdatedText}</span>
          )}
          <button
            type="button"
            className={styles.refresh}
            aria-label="새로고침"
            title="새로고침"
            disabled={vm.isRefreshing}
            onClick={vm.refresh}
          >
            <RotateCw
              className={clsx(styles.refreshIcon, vm.isRefreshing && styles.spin)}
              aria-hidden
            />
          </button>
        </div>
      </header>

      {vm.isKpiError ? (
        <section className={styles.kpiError}>
          <ErrorState message="요약 지표를 불러오지 못했습니다." onRetry={vm.retryKpi} />
        </section>
      ) : (
        <DashboardKpiCards cards={vm.kpiCards} isLoading={vm.isKpiLoading} />
      )}

      <div className={styles.panels}>
        <PendingOrdersPanel
          tabs={vm.pendingTabs}
          onSelectTab={vm.selectPendingType}
          rows={vm.pendingRows}
          linkState={vm.pendingLinkState}
          dateLabel={vm.pendingDateLabel}
          badgeLabel={vm.pendingBadgeLabel}
          emptyText={vm.pendingEmptyText}
          allHref={vm.pendingAllHref}
          page={vm.pendingPage}
          totalPages={vm.pendingTotalPages}
          onPageChange={vm.changePendingPage}
          pageSize={vm.pendingPageSize}
          onPageSizeChange={vm.changePendingPageSize}
          isLoading={vm.isPendingLoading}
          isError={vm.isPendingError}
          onRetry={vm.retryPending}
        />
        <RecentActivityCard
          bars={vm.activityBars}
          totalText={vm.activityTotalText}
          inboundTotalText={vm.inboundTotalText}
          outboundTotalText={vm.outboundTotalText}
          isLoading={vm.isActivityLoading}
          isError={vm.isActivityError}
          onRetry={vm.retryActivity}
        />
      </div>
    </div>
  )
}
