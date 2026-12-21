import { CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import { FieldOutboundLineTable } from '@/features/stocks/view/components/FieldOutboundLineTable/FieldOutboundLineTable'
import { FieldOutboundScanCard } from '@/features/stocks/view/components/FieldOutboundScanCard/FieldOutboundScanCard'
import { useFieldOutboundViewModel } from '@/features/stocks/viewmodel/useFieldOutboundViewModel'
import {
  Button,
  ConfirmDialog,
  ErrorState,
  FormField,
  InputBox,
  Modal,
  SegmentedControl,
  TextArea,
} from '@/shared/ui'
import styles from './FieldOutboundPage.module.css'

// SO-07 현장 출고 등록 (지점). 스캔한 부품을 모아 내 지점 창고에서 바로 차감한다
export function FieldOutboundPage() {
  const vm = useFieldOutboundViewModel()

  if (vm.isWarehouseError) {
    return <ErrorState message="내 지점 창고를 불러오지 못했습니다" onRetry={vm.retryWarehouse} />
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <nav className={styles.breadcrumb} aria-label="경로">
          <span>구매/발주</span>
          <span aria-hidden>›</span>
          <span>현장 출고</span>
        </nav>
        <h1 className={styles.title}>현장 출고 등록</h1>
      </div>

      <div className={styles.topGrid}>
        <FieldOutboundScanCard
          code={vm.scanCode}
          message={vm.scanMessage}
          isDisabled={vm.isScanDisabled || vm.isBusy}
          onCodeChange={vm.changeScanCode}
          onSubmit={vm.submitScan}
        />

        <section className={styles.card} aria-labelledby="so7-info">
          <div className={styles.cardHeader}>
            <h2 id="so7-info" className={styles.cardTitle}>
              출고 정보
            </h2>
          </div>
          <div className={styles.infoGrid}>
            <FormField
              label="작업번호"
              htmlFor="so7-work-order"
              hint="출고 등록 시 자동 생성됩니다"
            >
              <InputBox
                id="so7-work-order"
                value={vm.workOrderText}
                suffix={<span className={styles.suffix}>등록 시 부여</span>}
                readOnly
              />
            </FormField>
            <FormField label="등록자" htmlFor="so7-actor" hint="등록 시 자동 기록">
              <InputBox
                id="so7-actor"
                value={vm.actorName}
                suffix={<span className={styles.suffix}>로그인 사용자</span>}
                readOnly
              />
            </FormField>
            <FormField
              label="사용 사유"
              htmlFor="so7-reason"
              isRequired
              hint="기본값 수리, 기타 선택 시 메모 필수"
            >
              <SegmentedControl
                aria-label="사용 사유"
                options={vm.reasonOptions}
                value={vm.reason}
                disabled={vm.isBusy}
                onValueChange={vm.changeReason}
              />
            </FormField>
            <FormField
              label="출고 창고"
              htmlFor="so7-warehouse"
              hint="현재고는 이 창고 기준으로 표시됩니다"
            >
              <InputBox
                id="so7-warehouse"
                value={vm.warehouseName}
                suffix={<span className={styles.suffix}>자기 지점, 고정</span>}
                readOnly
              />
            </FormField>
            <FormField
              className={styles.memoField}
              label="메모"
              htmlFor="so7-memo"
              isRequired={vm.isMemoRequired}
              labelNote={vm.isMemoRequired ? undefined : '(선택)'}
              error={vm.memoError}
              counter={vm.memoCounter}
            >
              <TextArea
                id="so7-memo"
                className={styles.memo}
                maxLength={vm.memoMaxLength}
                placeholder={vm.memoPlaceholder}
                isInvalid={Boolean(vm.memoError)}
                disabled={vm.isBusy}
                {...vm.memoField}
              />
            </FormField>
          </div>
        </section>
      </div>

      <FieldOutboundLineTable
        rows={vm.rows}
        linesError={vm.linesError}
        itemCountText={vm.itemCountText}
        totalQuantityText={vm.totalQuantityText}
        totalAmountText={vm.totalAmountText}
        isBusy={vm.isBusy}
        onQuantityChange={vm.changeQuantity}
        onStep={vm.stepQuantity}
        onRemove={vm.removeLine}
      />

      <div className={styles.actionBar}>
        {vm.submitError && (
          <p className={styles.submitError} role="alert">
            {vm.submitError}
          </p>
        )}
        <div className={styles.actionButtons}>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={vm.isResetDisabled}
            onClick={vm.openReset}
          >
            초기화
          </Button>
          <Button type="button" size="lg" isLoading={vm.isBusy} onClick={vm.openConfirm}>
            출고 등록
          </Button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={vm.isConfirmOpen}
        title="출고 등록"
        description={
          <div className={styles.summary}>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>총 품목</span>
              <strong className={styles.summaryValue}>{vm.itemCountText}종</strong>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryLabel}>합계</span>
              <strong className={styles.summaryValue}>{vm.totalQuantityText}개</strong>
            </div>
          </div>
        }
        confirmLabel="출고 등록"
        isPending={vm.isBusy}
        onConfirm={vm.confirm}
        onClose={vm.closeConfirm}
      />

      <ConfirmDialog
        isOpen={vm.isResetOpen}
        title="출고 품목 초기화"
        description="스캔한 품목과 입력한 출고 정보가 모두 지워집니다."
        confirmLabel="초기화"
        tone="danger"
        onConfirm={vm.confirmReset}
        onClose={vm.closeReset}
      />

      <Modal
        isOpen={vm.result !== null}
        size="sm"
        title="출고 등록 완료"
        onRequestClose={vm.continueScan}
        footer={
          <>
            <Link to={vm.movementHistoryHref} className={styles.historyLink}>
              재고 이력 보기
            </Link>
            <Button type="button" size="lg" onClick={vm.continueScan}>
              계속 스캔
            </Button>
          </>
        }
      >
        {vm.result && (
          <div className={styles.done}>
            <CircleCheck className={styles.doneIcon} aria-hidden />
            <p className={styles.doneTitle}>작업번호 {vm.result.referenceNumber}</p>
            <p className={styles.doneText}>{vm.resultSummaryText}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}
