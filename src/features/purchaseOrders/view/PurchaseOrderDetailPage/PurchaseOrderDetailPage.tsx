import clsx from 'clsx'
import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { PurchaseOrderCancelModal } from '@/features/purchaseOrders/view/components/PurchaseOrderCancelModal/PurchaseOrderCancelModal'
import { PurchaseOrderReceiveModal } from '@/features/purchaseOrders/view/components/PurchaseOrderReceiveModal/PurchaseOrderReceiveModal'
import { PurchaseOrderStatusBadge } from '@/features/purchaseOrders/view/components/PurchaseOrderStatusBadge/PurchaseOrderStatusBadge'
import { usePurchaseOrderDetailViewModel } from '@/features/purchaseOrders/viewmodel/usePurchaseOrderDetailViewModel'
import { Button, ConfirmDialog, ErrorState } from '@/shared/ui'
import styles from './PurchaseOrderDetailPage.module.css'

export function PurchaseOrderDetailPage() {
  const vm = usePurchaseOrderDetailViewModel()

  if (vm.isNotFound) {
    return (
      <div className={styles.state}>
        <p>구매 주문을 찾을 수 없습니다.</p>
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
        <Link to={vm.listHref} className={styles.back} aria-label="구매 주문 목록으로">
          <ChevronLeft aria-hidden />
        </Link>
        <div className={styles.titleGroup}>
          <span className={styles.breadcrumb}>구매 › 구매 주문</span>
          <div className={styles.titleLine}>
            <h1 className={styles.title}>{vm.orderNumber || '…'}</h1>
            {vm.status && <PurchaseOrderStatusBadge status={vm.status} />}
          </div>
        </div>
        <div className={styles.actions}>
          {vm.canCancelAction && (
            <Button type="button" variant="secondary" onClick={() => vm.openDialog('cancel')}>
              <span className={styles.dangerText}>취소</span>
            </Button>
          )}
          {vm.canConfirmAction && (
            <Button type="button" onClick={() => vm.openDialog('confirm')}>
              확정
            </Button>
          )}
          {vm.canReceiveAction && (
            <Button type="button" onClick={() => vm.openDialog('receive')}>
              입고 처리
            </Button>
          )}
        </div>
      </div>

      {vm.processingNotice && (
        <p className={clsx(styles.statusNotice, styles.processing)} role="status">
          {vm.processingNotice}
        </p>
      )}
      {vm.receiptFailureNotice && (
        <p className={clsx(styles.statusNotice, styles.failure)} role="alert">
          {vm.receiptFailureNotice}
        </p>
      )}

      <div className={styles.body}>
        <div className={styles.main}>
          <section className={styles.card} aria-labelledby="po-detail-info">
            <div className={styles.cardHeader}>
              <h2 id="po-detail-info" className={styles.cardTitle}>
                주문 정보
              </h2>
              {vm.lastUpdatedText && (
                <span className={styles.cardMeta}>최종 수정, {vm.lastUpdatedText}</span>
              )}
            </div>
            <dl className={styles.infoGrid}>
              {vm.isLoading
                ? Array.from({ length: 8 }, (_, index) => (
                    <div key={index} className={styles.infoCell}>
                      <span className={styles.skeleton} />
                    </div>
                  ))
                : vm.infoFields.map((field) => (
                    <div key={field.label} className={styles.infoCell}>
                      <dt className={styles.infoLabel}>{field.label}</dt>
                      <dd
                        className={clsx(styles.infoValue, field.isEmphasis && styles.infoEmphasis)}
                      >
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

          <section className={styles.card} aria-labelledby="po-detail-lines">
            <div className={styles.cardHeader}>
              <div className={styles.cardTitleGroup}>
                <h2 id="po-detail-lines" className={styles.cardTitle}>
                  주문 품목
                </h2>
                <span className={styles.countBadge}>{vm.lineCountText} 라인</span>
              </div>
              <span className={styles.cardMeta}>{vm.lineStateText}</span>
            </div>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col" className={styles.th}>
                    부품
                  </th>
                  <th scope="col" className={clsx(styles.th, styles.colUnit)}>
                    단위
                  </th>
                  <th scope="col" className={clsx(styles.th, styles.colNumber, styles.right)}>
                    발주 수량
                  </th>
                  <th
                    scope="col"
                    className={clsx(styles.th, styles.colNumber, styles.right)}
                    title="납품 창고 기준, 조회 시점"
                  >
                    현재고
                  </th>
                  <th scope="col" className={clsx(styles.th, styles.colNumber, styles.right)}>
                    단가
                  </th>
                  <th scope="col" className={clsx(styles.th, styles.colAmount, styles.right)}>
                    금액
                  </th>
                </tr>
              </thead>
              <tbody>
                {vm.lineRows.map((line) => (
                  <tr key={line.key} className={styles.row}>
                    <td className={styles.td}>
                      <span className={styles.itemName}>{line.itemName}</span>
                      <span className={styles.itemSku}>{line.itemSku}</span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.unit}>{line.unit}</span>
                    </td>
                    <td className={clsx(styles.td, styles.right, styles.bold)}>
                      {line.quantityText}
                    </td>
                    <td
                      className={clsx(
                        styles.td,
                        styles.right,
                        line.isStockFailed && styles.stockFailed,
                      )}
                    >
                      {line.stockText}
                    </td>
                    <td className={clsx(styles.td, styles.right, styles.muted)}>
                      {line.priceText}
                    </td>
                    <td className={clsx(styles.td, styles.right, styles.bold)}>
                      {line.amountText}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {vm.isStockUnavailable && (
              <p className={styles.stockNotice} role="status">
                재고를 불러오지 못해 현재고를 표시할 수 없습니다. 주문 내용은 정상입니다.
              </p>
            )}

            <div className={styles.memos}>
              <div className={styles.memoField}>
                <span className={styles.memoLabel}>요청 메모</span>
                <div
                  className={clsx(styles.memoBox, vm.isRequestMemoEmpty && styles.memoEmpty)}
                  tabIndex={0}
                  aria-label="요청 메모"
                >
                  {vm.requestMemoText}
                </div>
              </div>
              <div className={styles.memoField}>
                <span className={styles.memoLabel}>입고 메모</span>
                <div
                  className={clsx(styles.memoBox, vm.isReceiptMemoEmpty && styles.memoEmpty)}
                  tabIndex={0}
                  aria-label="입고 메모"
                >
                  {vm.receiptMemoText}
                </div>
              </div>
            </div>

            <div className={styles.totals}>
              <span>
                총 품목 수 <strong className={styles.totalValue}>{vm.lineCountText}</strong>종
              </span>
              <span>
                총 수량 <strong className={styles.totalValue}>{vm.totalQuantityText}</strong>
              </span>
              <span className={styles.totalAmountLabel}>총 금액</span>
              <strong className={styles.totalAmount}>{vm.totalAmountText}</strong>
            </div>
          </section>
        </div>

        <aside className={clsx(styles.card, styles.history)} aria-labelledby="po-detail-history">
          <div className={styles.cardHeader}>
            <h2 id="po-detail-history" className={styles.cardTitle}>
              변경 이력
            </h2>
            <span className={styles.cardMeta}>{vm.historyRows.length}건</span>
          </div>
          <ol className={styles.historyList}>
            {vm.historyRows.map((history) => (
              <li key={history.key} className={styles.historyItem}>
                <span className={styles.historyHead}>
                  <PurchaseOrderStatusBadge status={history.status} />
                  <span className={styles.cardMeta}>{history.atText}</span>
                </span>
                <span className={styles.historyBy}>{history.byText}</span>
                <span className={styles.historyLabel}>{history.label}</span>
                {history.memo && <p className={styles.historyMemo}>{history.memo}</p>}
              </li>
            ))}
          </ol>
        </aside>
      </div>

      <ConfirmDialog
        isOpen={vm.dialog === 'confirm'}
        title="구매 주문을 확정할까요?"
        description="확정하면 승인 상태로 바뀌고 공급사에 발주가 진행됩니다. 이후 품목이 도착하면 입고 처리할 수 있습니다."
        confirmLabel="확정"
        isPending={vm.isConfirming}
        onConfirm={vm.confirm}
        onClose={vm.closeDialog}
      />
      {vm.dialog === 'receive' && vm.order && (
        <PurchaseOrderReceiveModal order={vm.order} onClose={vm.closeDialog} />
      )}
      {vm.dialog === 'cancel' && vm.order && (
        <PurchaseOrderCancelModal order={vm.order} onClose={vm.closeDialog} />
      )}
    </div>
  )
}
