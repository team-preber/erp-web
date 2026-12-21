import { Plus, RotateCw } from 'lucide-react'
import { Link } from 'react-router'
import { BranchKpiCards } from '@/features/dashboard/view/components/BranchKpiCards/BranchKpiCards'
import { BranchOrderCard } from '@/features/dashboard/view/components/BranchOrderCard/BranchOrderCard'
import { FieldOutboundCard } from '@/features/dashboard/view/components/FieldOutboundCard/FieldOutboundCard'
import { LowStockCard } from '@/features/dashboard/view/components/LowStockCard/LowStockCard'
import { useBranchDashboardViewModel } from '@/features/dashboard/viewmodel/useBranchDashboardViewModel'
import { Badge, Button } from '@/shared/ui'
import styles from './BranchDashboardPage.module.css'

// DA-02 지점 대시보드
export function BranchDashboardPage() {
  const vm = useBranchDashboardViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>지점 대시보드</h1>
          {vm.branchName && <Badge tone="primary">{vm.branchName}</Badge>}
          <span className={styles.basisDate}>{vm.basisDateText}</span>
        </div>
        <div className={styles.actions}>
          {vm.updatedText && (
            <span className={styles.updated}>마지막 업데이트 {vm.updatedText}</span>
          )}
          <Button
            type="button"
            variant="secondary"
            className={styles.refreshButton}
            aria-label="새로고침"
            disabled={vm.isRefreshing}
            onClick={vm.refresh}
          >
            <RotateCw className={styles.icon} aria-hidden />
          </Button>
          {vm.canCreateOrder && (
            <Link
              to={vm.createOrderHref}
              state={vm.backToDashboardState}
              className={styles.createLink}
            >
              <Plus className={styles.icon} aria-hidden />
              발주 요청 등록
            </Link>
          )}
        </div>
      </div>

      <BranchKpiCards cards={vm.kpiCards} />

      <div className={styles.body}>
        <FieldOutboundCard
          tabs={vm.outboundTabs}
          rows={vm.outboundRows}
          isAmountVisible={vm.isAmountVisible}
          historyHref={vm.fieldOutboundHistoryHref}
          isLoading={vm.isOutboundLoading}
          isError={vm.isOutboundError}
          errorMessage={vm.outboundErrorMessage}
          onPeriodChange={vm.selectPeriod}
          onRetry={vm.retryOutbounds}
        />

        <div className={styles.side}>
          <LowStockCard
            rows={vm.lowStockRows}
            selectedCount={vm.selectedLowCount}
            isAllSelected={vm.isAllLowSelected}
            canCreateOrder={vm.canCreateOrder}
            canRequestOrder={vm.canRequestOrder}
            stockListHref={vm.stockListHref}
            isLoading={vm.isLowStockLoading}
            isError={vm.isLowStockError}
            errorMessage={vm.lowStockErrorMessage}
            onToggle={vm.toggleLowStock}
            onToggleAll={vm.toggleAllLowStocks}
            onRequestOrder={vm.requestOrder}
            onRetry={vm.retryLowStocks}
          />
          <BranchOrderCard
            activeCountText={vm.activeOrderCountText}
            rows={vm.branchOrderRows}
            listHref={vm.branchOrdersHref}
            linkState={vm.backToDashboardState}
            isLoading={vm.isOrderLoading}
            isError={vm.isOrderError}
            errorMessage={vm.orderErrorMessage}
            onRetry={vm.retryOrders}
          />
        </div>
      </div>
    </div>
  )
}
