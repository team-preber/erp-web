import clsx from 'clsx'
import { Link } from 'react-router'
import { FieldOutboundLineTable } from '@/features/stocks/view/components/FieldOutboundLineTable/FieldOutboundLineTable'
import { FieldOutboundScanCard } from '@/features/stocks/view/components/FieldOutboundScanCard/FieldOutboundScanCard'
import { useFieldOutboundViewModel } from '@/features/stocks/viewmodel/useFieldOutboundViewModel'
import { Button, ConfirmDialog, ErrorState, FormField, ResultDialog, TextArea } from '@/shared/ui'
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
          isCameraOn={vm.isCameraOn}
          onCodeChange={vm.changeScanCode}
          onSubmit={vm.submitScan}
          onCameraToggle={vm.toggleCamera}
          onBarcodeDetect={vm.scanBarcode}
        />

        <section className={styles.card} aria-labelledby="so7-info">
          <div className={styles.cardHeader}>
            <h2 id="so7-info" className={styles.cardTitle}>
              출고 정보
            </h2>
          </div>
          <div className={styles.infoGrid}>
            {/* 읽기 전용 값: 입력칸이 아니라 회색 박스 */}
            <div className={styles.field}>
              <span className={styles.label}>작업번호</span>
              <div className={styles.readonlyBox}>
                <span className={styles.placeholderValue}>{vm.workOrderText}</span>
                <span className={styles.boxNote}>등록 시 부여</span>
              </div>
            </div>
            <div className={styles.field}>
              <span className={styles.label}>등록자</span>
              <div className={styles.readonlyBox}>
                <strong>{vm.actorName}</strong>
              </div>
            </div>
            <div className={styles.field}>
              <span id="so7-reason" className={styles.label}>
                사용 사유 <span className={styles.required}>*</span>
              </span>
              <div role="radiogroup" aria-labelledby="so7-reason" className={styles.reasonGroup}>
                {/* 진짜 라디오를 숨겨 두고 라벨을 버튼처럼 그린다. 방향키 이동 · Tab 한 번은 브라우저가 처리 */}
                {vm.reasonChoices.map((choice) => (
                  <label
                    key={choice.value}
                    className={clsx(styles.reasonButton, choice.isSelected && styles.reasonOn)}
                  >
                    <input
                      type="radio"
                      name="so7-reason"
                      className={styles.reasonInput}
                      value={choice.value}
                      checked={choice.isSelected}
                      disabled={vm.isBusy}
                      onChange={() => vm.changeReason(choice.value)}
                    />
                    {choice.label}
                  </label>
                ))}
              </div>
            </div>
            <div className={styles.field}>
              <span className={styles.label}>출고 창고</span>
              <div className={styles.readonlyBox}>
                <strong>{vm.warehouseName}</strong>
              </div>
            </div>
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
                // 오류 문구(FormField가 '<id>-message'로 그린다)를 화면 읽기 프로그램이 함께 읽게 연결
                aria-describedby={vm.memoError ? 'so7-memo-message' : undefined}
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
        hasStaleLines={vm.hasStaleLines}
        onRefreshStale={vm.refreshStaleLines}
        itemCountText={vm.itemCountText}
        totalQuantityText={vm.totalQuantityText}
        totalAmountText={vm.totalAmountText}
        isBusy={vm.isBusy}
        onQuantityChange={vm.changeQuantity}
        onQuantityBlur={vm.fixQuantity}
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
          <Button
            type="button"
            size="lg"
            className={styles.submitButton}
            isLoading={vm.isBusy}
            onClick={vm.openConfirm}
          >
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

      <ResultDialog
        isOpen={vm.isDoneOpen}
        title="출고 등록 완료"
        onClose={vm.continueScan}
        actions={
          <>
            <Link to={vm.movementHistoryHref} className={styles.historyLink}>
              재고 이력 보기
            </Link>
            <Button type="button" size="lg" onClick={vm.continueScan}>
              계속 스캔
            </Button>
          </>
        }
      />
    </div>
  )
}
