import clsx from 'clsx'
import { ChevronLeft, Pencil } from 'lucide-react'
import { Link } from 'react-router'
import { PurchaseOrderStatusBadge } from '@/features/purchaseOrders/view/components/PurchaseOrderStatusBadge/PurchaseOrderStatusBadge'
import { VendorFormModal } from '@/features/vendors/view/components/VendorFormModal/VendorFormModal'
import { VendorStatusDialog } from '@/features/vendors/view/components/VendorStatusDialog/VendorStatusDialog'
import { useVendorDetailViewModel } from '@/features/vendors/viewmodel/useVendorDetailViewModel'
import { Badge, Button, ErrorState, LoadMore } from '@/shared/ui'
import styles from './VendorDetailPage.module.css'

const INFO_SKELETON_COUNT = 8
const HISTORY_SKELETON_COUNT = 4

export function VendorDetailPage() {
  const vm = useVendorDetailViewModel()

  if (vm.isNotFound) {
    return (
      <div className={styles.state}>
        <p>공급사를 찾을 수 없습니다.</p>
        <Link to={vm.listHref} className={styles.stateLink}>
          목록으로
        </Link>
      </div>
    )
  }
  if (vm.isError) {
    return <ErrorState message={vm.errorMessage} onRetry={vm.retry} />
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <Link to={vm.listHref} className={styles.back} aria-label="공급사 목록으로">
          <ChevronLeft aria-hidden />
        </Link>
        <div className={styles.titleGroup}>
          <span className={styles.breadcrumb}>구매 › 공급사 관리</span>
          <div className={styles.titleLine}>
            <h1 className={styles.title}>{vm.name || '…'}</h1>
            {vm.code && <span className={styles.code}>{vm.code}</span>}
            {vm.code && <Badge tone={vm.isActive ? 'success' : 'neutral'}>{vm.statusLabel}</Badge>}
          </div>
        </div>
        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            disabled={vm.isLoading}
            onClick={vm.openStatusChange}
          >
            <span className={vm.isActive ? styles.dangerText : styles.successText}>
              {vm.statusActionLabel}
            </span>
          </Button>
          <Button type="button" disabled={vm.isLoading} onClick={vm.openEdit}>
            <Pencil className={styles.buttonIcon} aria-hidden />
            수정
          </Button>
        </div>
      </div>

      <section className={styles.card} aria-labelledby="vd-detail-info">
        <div className={styles.cardHeader}>
          <h2 id="vd-detail-info" className={styles.cardTitle}>
            공급사 정보
          </h2>
        </div>
        <dl className={styles.infoGrid}>
          {vm.isLoading
            ? Array.from({ length: INFO_SKELETON_COUNT }, (_, index) => (
                <div key={index} className={styles.infoCell}>
                  <span className={styles.skeleton} />
                </div>
              ))
            : vm.infoFields.map((field) => (
                <div
                  key={field.label}
                  className={clsx(styles.infoCell, field.isWide && styles.infoWide)}
                >
                  <dt className={styles.infoLabel}>{field.label}</dt>
                  <dd className={styles.infoValue}>{field.value}</dd>
                </div>
              ))}
        </dl>
      </section>

      <div className={styles.kpiGrid}>
        {vm.kpis.map((kpi) => (
          <div key={kpi.label} className={styles.kpiCard}>
            <span className={styles.kpiLabel}>{kpi.label}</span>
            <strong className={styles.kpiValue}>{kpi.value}</strong>
            <span className={styles.kpiSub}>{kpi.sub}</span>
          </div>
        ))}
      </div>

      <section className={styles.card} aria-labelledby="vd-detail-history">
        <div className={styles.cardHeader}>
          <div className={styles.cardTitleGroup}>
            <h2 id="vd-detail-history" className={styles.cardTitle}>
              거래 이력
            </h2>
            <div className={styles.chips} role="group" aria-label="상태 필터">
              {vm.historyChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  aria-pressed={chip.isSelected}
                  className={clsx(styles.chip, chip.isSelected && styles.chipOn)}
                  onClick={() => vm.changeHistoryStatus(chip.key)}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
          <span className={styles.cardMeta}>
            최근 발주일 순, PO 번호를 누르면 구매 주문 상세로 이동합니다
          </span>
        </div>

        {vm.isHistoryError ? (
          <ErrorState message={vm.historyErrorMessage} onRetry={vm.retryHistory} />
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col" className={clsx(styles.th, styles.colOrder)}>
                  PO 번호
                </th>
                <th scope="col" className={clsx(styles.th, styles.colStatus)}>
                  상태
                </th>
                <th scope="col" className={clsx(styles.th, styles.colDate)}>
                  발주일
                </th>
                <th scope="col" className={clsx(styles.th, styles.colDate)}>
                  도착 희망일
                </th>
                <th scope="col" className={clsx(styles.th, styles.colDate)}>
                  입고일
                </th>
                <th scope="col" className={styles.th}>
                  입고 창고
                </th>
                <th scope="col" className={clsx(styles.th, styles.colCount, styles.right)}>
                  품목 수
                </th>
                <th scope="col" className={clsx(styles.th, styles.colAmount, styles.right)}>
                  금액
                </th>
                <th scope="col" className={clsx(styles.th, styles.colUser)}>
                  작성자
                </th>
              </tr>
            </thead>
            <tbody>
              {vm.isHistoryLoading
                ? Array.from({ length: HISTORY_SKELETON_COUNT }, (_, index) => (
                    <tr key={`skeleton-${index}`} className={styles.row} aria-hidden>
                      <td colSpan={9} className={styles.td}>
                        <span className={styles.rowSkeleton} />
                      </td>
                    </tr>
                  ))
                : vm.historyRows.map((row) => (
                    <tr key={row.id} className={styles.row}>
                      <td className={styles.td}>
                        <Link to={row.href} className={styles.orderLink}>
                          {row.orderNumber}
                        </Link>
                      </td>
                      <td className={styles.td}>
                        <PurchaseOrderStatusBadge status={row.status} />
                      </td>
                      <td className={styles.td}>{row.confirmedText}</td>
                      <td className={styles.td}>{row.expectedArrivalText}</td>
                      <td className={styles.td}>{row.receiptText}</td>
                      <td className={clsx(styles.td, styles.muted)}>{row.warehouseText}</td>
                      <td className={clsx(styles.td, styles.right)}>{row.lineCountText}</td>
                      <td className={clsx(styles.td, styles.right, styles.bold)}>
                        {row.amountText}
                      </td>
                      <td className={clsx(styles.td, styles.muted)}>{row.createdByText}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
        )}
        {vm.isHistoryEmpty && <p className={styles.empty}>{vm.historyEmptyText}</p>}
        {!vm.isHistoryError && !vm.isHistoryLoading && (
          <LoadMore
            hasNextPage={vm.hasNextHistory}
            isFetchingNextPage={vm.isFetchingNextHistory}
            isError={vm.isNextHistoryError}
            hasItems={vm.historyRows.length > 0}
            onLoadMore={vm.loadNextHistory}
          />
        )}
      </section>

      {vm.formTarget && <VendorFormModal target={vm.formTarget} onClose={vm.closeForm} />}

      <VendorStatusDialog
        isOpen={vm.isStatusDialogOpen}
        code={vm.code}
        name={vm.name}
        isActive={vm.isActive}
        isPending={vm.isChangingStatus}
        onConfirm={vm.confirmStatusChange}
        onClose={vm.closeStatusChange}
      />
    </div>
  )
}
