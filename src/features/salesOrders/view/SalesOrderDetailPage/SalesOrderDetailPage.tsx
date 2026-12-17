import clsx from 'clsx'
import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { SalesOrderHistoryCard } from '@/features/salesOrders/view/components/SalesOrderHistoryCard/SalesOrderHistoryCard'
import { SalesOrderLinesCard } from '@/features/salesOrders/view/components/SalesOrderLinesCard/SalesOrderLinesCard'
import { SalesOrderStatusBadge } from '@/features/salesOrders/view/components/SalesOrderStatusBadge/SalesOrderStatusBadge'
import { SalesOrderUrgentBadge } from '@/features/salesOrders/view/components/SalesOrderUrgentBadge/SalesOrderUrgentBadge'
import { useSalesOrderDetailViewModel } from '@/features/salesOrders/viewmodel/useSalesOrderDetailViewModel'
import { Button, ErrorState } from '@/shared/ui'
import styles from './SalesOrderDetailPage.module.css'
import { SalesOrderCancelModal } from '@/features/salesOrders/view/components/SalesOrderCancelModal/SalesOrderCancelModal.tsx'

// SO-02 발주 요청 상세 (본사 · 지점 공용). 버튼은 서버 availableActions로 정해진다
export function SalesOrderDetailPage() {
  const vm = useSalesOrderDetailViewModel()

  if (vm.isError) {
    return <ErrorState message={vm.errorMessage} onRetry={vm.retry} />
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <Link to={vm.backHref} className={styles.back} aria-label={vm.backLabel}>
          <ChevronLeft aria-hidden />
        </Link>
        <div className={styles.titleGroup}>
          <span className={styles.breadcrumb}>{vm.breadcrumb}</span>
          <div className={styles.titleLine}>
            <h1 className={styles.title}>{vm.orderNumber || '…'}</h1>
            {vm.status && <SalesOrderStatusBadge status={vm.status} />}
            {vm.isUrgent && <SalesOrderUrgentBadge />}
            {vm.isViewOnly && <span className={styles.viewOnly}>조회 전용</span>}
          </div>
        </div>
        <div className={styles.actions}>
          {vm.actionButtons.map((button) =>
            button.href ? (
              <Link key={button.action} to={button.href} className={styles.actionLink}>
                {button.label}
              </Link>
            ) : (
              <Button
                key={button.action}
                type="button"
                variant={button.tone === 'primary' ? 'primary' : 'secondary'}
                onClick={() => vm.pressAction(button.action)}
              >
                <span className={clsx(button.tone === 'danger' && styles.dangerText)}>
                  {button.label}
                </span>
              </Button>
            ),
          )}
        </div>
      </div>

      <div className={styles.body}>
        <div className={styles.main}>
          <section className={styles.card} aria-labelledby="so-detail-info">
            <div className={styles.cardHeader}>
              <h2 id="so-detail-info" className={styles.cardTitle}>
                요청 정보
              </h2>
              <span className={styles.cardMeta}>{vm.infoSummaryText}</span>
            </div>
            <dl className={styles.infoGrid}>
              {vm.isLoading
                ? Array.from({ length: 6 }, (_, index) => (
                    <div key={index} className={styles.infoCell}>
                      <span className={styles.skeleton} />
                    </div>
                  ))
                : vm.infoFields.map((field) => (
                    <div key={field.label} className={styles.infoCell}>
                      <dt className={styles.infoLabel}>{field.label}</dt>
                      <dd className={styles.infoValue}>
                        {field.value}
                        {field.sub && (
                          <span className={clsx(styles.infoSub, field.isDanger && styles.danger)}>
                            {field.sub}
                          </span>
                        )}
                      </dd>
                    </div>
                  ))}
            </dl>
          </section>

          <SalesOrderLinesCard
            lineCountText={vm.lineCountText}
            lineRows={vm.lineRows}
            requestMemoText={vm.requestMemoText}
            isRequestMemoEmpty={vm.isRequestMemoEmpty}
            arrivalMemoText={vm.arrivalMemoText}
            isArrivalMemoEmpty={vm.isArrivalMemoEmpty}
            requestedTotalText={vm.requestedTotalText}
            approvedTotalText={vm.approvedTotalText}
          />
        </div>

        <SalesOrderHistoryCard rows={vm.historyRows} />
      </div>

      {vm.dialog === 'cancel' && vm.order && (
        <SalesOrderCancelModal order={vm.order} onClose={vm.closeDialog} />
      )}
      {/* 승인(SalesOrderApproveModal) · 반려(SalesOrderRejectModal)는 본사 작업에서 이 아래에 한 줄씩 추가 */}
    </div>
  )
}
