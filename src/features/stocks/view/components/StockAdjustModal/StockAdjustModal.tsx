import clsx from 'clsx'
import { Info } from 'lucide-react'
import {
  useStockAdjustModalViewModel,
  type StockAdjustTarget,
} from '@/features/stocks/viewmodel/useStockAdjustModalViewModel'
import { Button, ConfirmDialog, FormField, InputBox, Modal, Select, TextArea } from '@/shared/ui'
import styles from './StockAdjustModal.module.css'

type StockAdjustModalProps = {
  target: StockAdjustTarget
  onClose: () => void
}

// 재고 조정 (상세 패널에서만 연다)
export function StockAdjustModal({ target, onClose }: StockAdjustModalProps) {
  const vm = useStockAdjustModalViewModel({ target, onClose })

  return (
    <>
      <Modal
        isOpen
        size="sm"
        title="재고 조정"
        onRequestClose={vm.requestClose}
        isCloseDisabled={vm.isBusy}
        footer={
          <div className={styles.footerActions}>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              disabled={vm.isBusy}
              onClick={vm.requestClose}
            >
              취소
            </Button>
            <Button
              type="button"
              size="lg"
              isLoading={vm.isBusy}
              disabled={vm.isSubmitDisabled}
              onClick={vm.submit}
            >
              조정 저장
            </Button>
          </div>
        }
      >
        <div className={styles.form}>
          <FormField label="부품" htmlFor="iv-adjust-item">
            <InputBox id="iv-adjust-item" value={vm.itemText} disabled isMonospace={false} />
          </FormField>

          {vm.conflictText && (
            <p className={styles.conflict} role="alert">
              {vm.conflictText}
            </p>
          )}

          <div className={styles.row}>
            <FormField label="창고" htmlFor="iv-adjust-warehouse">
              <InputBox id="iv-adjust-warehouse" value={vm.warehouseName} disabled />
            </FormField>
            <div className={styles.field}>
              <span className={styles.label}>현재 재고</span>
              <div className={clsx(styles.readout, vm.isCurrentChanged && styles.readoutChanged)}>
                <strong className={styles.readoutValue}>
                  {vm.currentText}
                  {vm.isCurrentChanged && <span className={styles.changedBadge}>방금 바뀜</span>}
                </strong>
                <span className={styles.unit}>{vm.unit}</span>
              </div>
              <p className={clsx(styles.note, vm.isCurrentError && styles.noteDanger)}>
                {vm.currentNote}
                {vm.isCurrentError && (
                  <button type="button" className={styles.retry} onClick={vm.retryCurrent}>
                    다시 시도
                  </button>
                )}
              </p>
            </div>
          </div>

          <fieldset className={styles.typeField} disabled={vm.isBusy}>
            <legend className={styles.legend}>
              조정 유형 <span className={styles.required}>*</span>
            </legend>
            <div className={styles.typeChoices}>
              {vm.typeChoices.map((choice) => (
                <label
                  key={choice.value}
                  className={clsx(
                    styles.typeChoice,
                    vm.adjustmentType === choice.value && styles.typeChoiceSelected,
                  )}
                >
                  <input
                    type="radio"
                    name="iv-adjust-type"
                    className={styles.radio}
                    value={choice.value}
                    checked={vm.adjustmentType === choice.value}
                    onChange={() => vm.changeAdjustmentType(choice.value)}
                  />
                  {choice.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className={styles.row}>
            <FormField
              label={vm.quantityLabel}
              htmlFor="iv-adjust-quantity"
              isRequired
              error={vm.quantityError}
              hint={vm.quantityHint}
              hintTone={vm.isQuantityWarning ? 'warning' : 'muted'}
            >
              <InputBox
                id="iv-adjust-quantity"
                inputMode="numeric"
                autoComplete="off"
                align="right"
                placeholder="0"
                value={vm.quantity}
                maxLength={vm.quantityMaxLength}
                suffix={vm.unit}
                disabled={vm.isBusy}
                isInvalid={Boolean(vm.quantityError) || vm.isQuantityWarning}
                aria-describedby="iv-adjust-quantity-message"
                onChange={(event) => vm.changeQuantity(event.target.value)}
              />
              {vm.quickAdds.length > 0 && (
                <div className={styles.quickAdds}>
                  {vm.quickAdds.map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      className={styles.quickAdd}
                      disabled={vm.isBusy}
                      onClick={() => vm.addQuantity(amount)}
                    >
                      +{amount}
                    </button>
                  ))}
                </div>
              )}
            </FormField>
            <div className={styles.field}>
              <span className={styles.label}>조정 후 예상 재고</span>
              <div className={clsx(styles.expect, vm.isExpectNegative && styles.expectNegative)}>
                <strong className={styles.readoutValue}>{vm.expectText}</strong>
                <span className={styles.unit}>{vm.expectFormula}</span>
              </div>
            </div>
          </div>

          <div className={styles.reasonRow}>
            <FormField label="사유" htmlFor="iv-adjust-reason" isRequired error={vm.reasonError}>
              <Select
                id="iv-adjust-reason"
                aria-label="사유"
                size="lg"
                options={vm.reasonOptions}
                value={vm.reason}
                disabled={vm.isBusy}
                isInvalid={Boolean(vm.reasonError)}
                onValueChange={vm.changeReason}
              />
            </FormField>
            <FormField
              label="메모"
              htmlFor="iv-adjust-memo"
              isRequired={vm.isMemoRequired}
              labelNote={vm.isMemoRequired ? undefined : '(선택)'}
              error={vm.memoError}
              hint={vm.memoHint}
              hintTone="warning"
              counter={vm.memoCounter}
            >
              <TextArea
                id="iv-adjust-memo"
                className={styles.memo}
                value={vm.memo}
                maxLength={vm.memoMaxLength}
                placeholder="조정 배경, 근거, 전표번호 등"
                disabled={vm.isBusy}
                isInvalid={Boolean(vm.memoError)}
                aria-describedby="iv-adjust-memo-message"
                onChange={(event) => vm.changeMemo(event.target.value)}
              />
            </FormField>
          </div>

          <div className={styles.info}>
            <Info className={styles.infoIcon} aria-hidden />
            <p>
              조정은 즉시 반영되어 재고 이력에 기록됩니다. 취소,롤백은 역방향 조정으로 보정합니다.
            </p>
          </div>

          {vm.submitError && (
            <p className={styles.submitError} role="alert">
              {vm.submitError}
            </p>
          )}
        </div>
      </Modal>
      <ConfirmDialog
        isOpen={vm.isDiscardOpen}
        title="작성 중인 내용이 있습니다"
        description="지금 닫으면 입력한 내용이 모두 사라집니다."
        cancelLabel="계속 작성"
        confirmLabel="변경 폐기 후 닫기"
        tone="danger"
        onConfirm={vm.discardAndClose}
        onClose={vm.keepEditing}
      />
    </>
  )
}
