import clsx from 'clsx'
import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { SalesOrderStatusBadge } from '@/features/salesOrders/view/components/SalesOrderStatusBadge/SalesOrderStatusBadge'
import { useBranchSalesOrderReceiveViewModel } from '@/features/salesOrders/viewmodel/useBranchSalesOrderReceiveViewModel'
import { Button, ConfirmDialog, ErrorState, FormField, InputBox, TextArea } from '@/shared/ui'
import styles from './BranchSalesOrderReceivePage.module.css'

// SO-06 도착 확인 (지점). 도착 수량 = 승인 수량 전량, 확정하면 지점 재고 증가 + RECEIVED
export function BranchSalesOrderReceivePage() {
  const vm = useBranchSalesOrderReceiveViewModel()

  if (vm.isError) {
    return <ErrorState message={vm.errorMessage} onRetry={vm.retry} />
  }
  if (vm.isLoading) {
    return <p className={styles.state}>불러오는 중…</p>
  }
  // 이미 도착 확인했거나 아직 승인 전인 주문 (URL을 직접 입력한 경우 등)
  if (!vm.canReceive) {
    return (
      <div className={styles.state}>
        <p>도착 확인할 수 있는 발주 요청이 아닙니다.</p>
        <Link to={vm.detailHref} className={styles.stateLink}>
          발주 요청 상세로
        </Link>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <Link to={vm.detailHref} className={styles.back} aria-label="발주 요청 상세로">
          <ChevronLeft aria-hidden />
        </Link>
        <div className={styles.titleGroup}>
          <nav className={styles.breadcrumb} aria-label="경로">
            <Link to={vm.listHref} className={styles.breadcrumbLink}>
              내 지점 발주 요청
            </Link>
            <span aria-hidden>›</span>
            <Link to={vm.detailHref} className={styles.breadcrumbLink}>
              {vm.orderNumber}
            </Link>
          </nav>
          <div className={styles.titleLine}>
            <h1 className={styles.title}>도착 입고 확인</h1>
            <span className={styles.orderNumber}>{vm.orderNumber}</span>
            {vm.status && <SalesOrderStatusBadge status={vm.status} />}
          </div>
        </div>
      </div>

      <section className={styles.card} aria-labelledby="so-receive-summary">
        <div className={styles.cardHeader}>
          <h2 id="so-receive-summary" className={styles.cardTitle}>
            발주 요약
          </h2>
        </div>
        <dl className={styles.summaryGrid}>
          <div className={styles.summaryCell}>
            <dt className={styles.summaryLabel}>본사 출고 일시</dt>
            <dd className={styles.summaryValue}>{vm.approvedAtText}</dd>
          </div>
          <div className={styles.summaryCell}>
            <dt className={styles.summaryLabel}>출고 창고</dt>
            <dd className={styles.summaryValue}>{vm.shippingWarehouseName}</dd>
          </div>
          <div className={styles.summaryCell}>
            <dt className={styles.summaryLabel}>수신 창고</dt>
            <dd className={styles.summaryValue}>{vm.branchName}</dd>
          </div>
        </dl>
      </section>

      <section className={clsx(styles.card, styles.linesCard)} aria-labelledby="so-receive-lines">
        <div className={styles.cardHeader}>
          <div className={styles.cardTitleGroup}>
            <h2 id="so-receive-lines" className={styles.cardTitle}>
              도착 품목 확인
            </h2>
            <span className={styles.countBadge}>{vm.lineCountText}</span>
          </div>
        </div>
        {/* 라인이 많으면 이 영역만 스크롤 (머리글 고정) */}
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col" className={styles.th}>
                  부품
                </th>
                <th scope="col" className={clsx(styles.th, styles.colUnit)}>
                  단위
                </th>
                <th scope="col" className={clsx(styles.th, styles.colQuantity, styles.right)}>
                  주문 수량
                </th>
                <th scope="col" className={clsx(styles.th, styles.colQuantity, styles.right)}>
                  도착 수량
                </th>
              </tr>
            </thead>
            <tbody>
              {vm.rows.map((row) => (
                <tr key={row.key} className={styles.row}>
                  <td className={styles.td}>
                    <span className={styles.itemName}>{row.itemName}</span>
                    <span className={styles.itemSku}>{row.itemSku}</span>
                  </td>
                  <td className={styles.td}>
                    <span className={styles.unit}>{row.unit}</span>
                  </td>
                  <td className={clsx(styles.td, styles.right, styles.bold)}>{row.quantityText}</td>
                  <td className={clsx(styles.td, styles.right, styles.bold, styles.primary)}>
                    {row.quantityText}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={styles.totals}>
          <span>
            총 품목 수 <strong className={styles.totalValue}>{vm.totalLineText}</strong>종
          </span>
          <span>
            주문 합계 <strong className={styles.totalValue}>{vm.totalQuantityText}</strong>
          </span>
          <span>
            도착 합계 <strong className={styles.primary}>{vm.totalQuantityText}</strong>
          </span>
        </div>
      </section>

      <section className={styles.card} aria-labelledby="so-receive-info">
        <div className={styles.cardHeader}>
          <h2 id="so-receive-info" className={styles.cardTitle}>
            도착 정보
          </h2>
        </div>
        <div className={styles.formGrid}>
          <FormField label="도착 일자" htmlFor="so-receive-date" isRequired error={vm.arrivalError}>
            <InputBox
              id="so-receive-date"
              type="date"
              className={styles.dateBox}
              // 달력 아이콘뿐 아니라 칸 어디를 눌러도 달력을 연다
              onClick={(event) => event.currentTarget.showPicker()}
              min={vm.arrivalMin}
              max={vm.arrivalMax}
              isInvalid={Boolean(vm.arrivalError)}
              disabled={vm.isBusy}
              {...vm.arrivalField}
            />
          </FormField>
          <FormField label="수령자" htmlFor="so-receive-user">
            <InputBox id="so-receive-user" value={vm.userName} readOnly />
          </FormField>
          <FormField
            className={styles.memoField}
            label="메모"
            htmlFor="so-receive-memo"
            labelNote="(선택)"
            error={vm.memoError}
            counter={vm.memoCounter}
          >
            <TextArea
              id="so-receive-memo"
              className={styles.memo}
              maxLength={vm.memoMaxLength}
              placeholder="포장 상태, 파손 부위, 본사 전달 사항 등"
              isInvalid={Boolean(vm.memoError)}
              disabled={vm.isBusy}
              {...vm.memoField}
            />
          </FormField>
        </div>
      </section>

      <div className={styles.actionBar}>
        {vm.submitError && (
          <p className={styles.submitError} role="alert">
            {vm.submitError}
          </p>
        )}
        <div className={styles.actionButtons}>
          <Link to={vm.detailHref} className={styles.cancelLink}>
            취소
          </Link>
          <Button type="button" size="lg" isLoading={vm.isBusy} onClick={vm.requestSubmit}>
            도착 확정
          </Button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={vm.isConfirmOpen}
        title="도착 확정"
        description={vm.confirmText}
        confirmLabel="도착 확정"
        isPending={vm.isBusy}
        onConfirm={vm.confirmSubmit}
        onClose={vm.cancelSubmit}
      />
    </div>
  )
}
