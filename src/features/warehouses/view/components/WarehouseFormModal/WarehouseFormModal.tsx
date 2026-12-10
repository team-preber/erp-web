import clsx from 'clsx'
import {
  useWarehouseFormViewModel,
  type WarehouseFormTarget,
} from '@/features/warehouses/viewmodel/useWarehouseFormViewModel'
import {
  Button,
  ConfirmDialog,
  ErrorState,
  FormField,
  InputBox,
  Modal,
  Select,
  TextArea,
} from '@/shared/ui'
import styles from './WarehouseFormModal.module.css'

type WarehouseFormModalProps = {
  target: WarehouseFormTarget
  onClose: () => void
}

// 창고 추가,수정
export function WarehouseFormModal({ target, onClose }: WarehouseFormModalProps) {
  const vm = useWarehouseFormViewModel({ target, onClose })

  return (
    <>
      <Modal
        isOpen
        size="sm"
        title={vm.title}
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
              title={vm.submitTitle}
              onClick={vm.submit}
            >
              {vm.submitLabel}
            </Button>
          </div>
        }
      >
        {vm.isLoadError && <ErrorState message={vm.loadErrorMessage} onRetry={vm.retryLoad} />}
        {vm.isLoading && <p className={styles.loading}>창고 정보를 불러오는 중…</p>}

        {vm.isFilled && (
          <div className={styles.form}>
            <div className={styles.row}>
              <FormField label="창고코드" htmlFor="wh-code" hint={vm.codeHint}>
                <InputBox
                  id="wh-code"
                  isMonospace={Boolean(vm.codeValue)}
                  value={vm.codeValue}
                  placeholder={vm.codePlaceholder}
                  disabled
                  aria-describedby="wh-code-message"
                />
              </FormField>
              <FormField
                label="창고명"
                htmlFor="wh-name"
                isRequired
                error={vm.nameError}
                counter={vm.nameCounter}
              >
                <InputBox
                  id="wh-name"
                  value={vm.name}
                  maxLength={vm.nameMaxLength}
                  placeholder="예) 서울 서대문지점"
                  isInvalid={Boolean(vm.nameError)}
                  aria-describedby="wh-name-message"
                  onChange={(event) => vm.changeName(event.target.value)}
                />
              </FormField>
            </div>

            <fieldset
              className={styles.typeField}
              aria-describedby="wh-type-message"
              disabled={vm.isTypeLocked}
            >
              <legend className={styles.legend}>
                유형 <span className={styles.required}>*</span>
              </legend>
              <div className={styles.typeChoices}>
                {vm.typeChoices.map((choice) => (
                  <label
                    key={choice.value}
                    className={clsx(
                      styles.typeChoice,
                      vm.type === choice.value && styles.typeChoiceSelected,
                      vm.isTypeLocked && styles.typeChoiceLocked,
                    )}
                  >
                    <input
                      type="radio"
                      name="wh-type"
                      className={styles.radio}
                      value={choice.value}
                      checked={vm.type === choice.value}
                      onChange={() => vm.changeType(choice.value)}
                    />
                    <span className={styles.choiceText}>
                      <strong className={styles.choiceLabel}>{choice.label}</strong>
                      <span className={styles.choiceDescription}>{choice.description}</span>
                    </span>
                  </label>
                ))}
              </div>
              <p
                id="wh-type-message"
                className={clsx(styles.message, vm.typeError && styles.messageError)}
                role={vm.typeError ? 'alert' : undefined}
              >
                {vm.typeError || vm.typeHint}
              </p>
            </fieldset>

            <FormField
              label="소속 권역 창고"
              htmlFor="wh-supply"
              isRequired={vm.isSupplyRequired}
              error={vm.supplyError}
              hint={vm.supplyHint}
            >
              <Select
                id="wh-supply"
                aria-label="소속 권역 창고"
                size="lg"
                options={vm.supplyOptions}
                value={vm.supplyWarehouseId}
                disabled={vm.isSupplyDisabled}
                isInvalid={Boolean(vm.supplyError)}
                onValueChange={vm.changeSupplyWarehouse}
              />
            </FormField>

            <FormField
              label="주소"
              htmlFor="wh-address"
              labelNote="(선택)"
              error={vm.addressError}
              counter={vm.addressCounter}
            >
              <TextArea
                id="wh-address"
                value={vm.address}
                maxLength={vm.addressMaxLength}
                placeholder="도로명/지번 주소"
                isInvalid={Boolean(vm.addressError)}
                aria-describedby="wh-address-message"
                onChange={(event) => vm.changeAddress(event.target.value)}
              />
            </FormField>
          </div>
        )}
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
