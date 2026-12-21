import clsx from 'clsx'
import {
  useVendorFormViewModel,
  type VendorFormTarget,
} from '@/features/vendors/viewmodel/useVendorFormViewModel'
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
import styles from './VendorFormModal.module.css'

type VendorFormModalProps = {
  target: VendorFormTarget
  onClose: () => void
}

// 공급사 추가, 수정
export function VendorFormModal({ target, onClose }: VendorFormModalProps) {
  const vm = useVendorFormViewModel({ target, onClose })

  return (
    <>
      <Modal
        isOpen
        size="md"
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
        {vm.isLoading && <p className={styles.loading}>공급사 정보를 불러오는 중…</p>}

        {vm.isFilled && (
          <div className={styles.form}>
            <div className={styles.row}>
              <FormField label="공급사코드" htmlFor="vd-code" hint={vm.codeHint}>
                <InputBox
                  id="vd-code"
                  isMonospace
                  value={vm.codeValue}
                  placeholder={vm.codePlaceholder}
                  disabled
                />
              </FormField>
              <FormField
                label="공급사명"
                htmlFor="vd-name"
                isRequired
                error={vm.nameError}
                counter={vm.nameCounter}
              >
                <InputBox
                  id="vd-name"
                  value={vm.name}
                  maxLength={vm.nameMaxLength}
                  placeholder="예) 모비스코리아"
                  isInvalid={Boolean(vm.nameError)}
                  onChange={(event) => vm.changeName(event.target.value)}
                />
              </FormField>
            </div>

            <fieldset className={styles.categoryField} aria-describedby="vd-category-message">
              <legend className={styles.legend}>
                담당 부품 영역 (대분류) <span className={styles.required}>*</span>
                <span className={styles.legendNote}>여러 개 선택 가능</span>
              </legend>
              {vm.isCategoryLoading && <p className={styles.muted}>대분류를 불러오는 중…</p>}
              {vm.isCategoryError && (
                <p className={styles.muted}>
                  대분류를 불러오지 못했습니다.{' '}
                  <button type="button" className={styles.retry} onClick={vm.retryCategories}>
                    다시 시도
                  </button>
                </p>
              )}
              <div className={styles.chips}>
                {vm.categoryChoices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    aria-pressed={choice.isSelected}
                    className={clsx(styles.chip, choice.isSelected && styles.chipOn)}
                    onClick={() => vm.toggleCategory(choice.id)}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
              <p
                id="vd-category-message"
                className={clsx(styles.message, vm.categoryError && styles.messageError)}
                role={vm.categoryError ? 'alert' : undefined}
              >
                {vm.categoryError || vm.categoryHint}
              </p>
            </fieldset>

            <div className={styles.row}>
              <FormField label="담당자" htmlFor="vd-contact" isRequired error={vm.contactNameError}>
                <InputBox
                  id="vd-contact"
                  value={vm.contactName}
                  maxLength={vm.contactNameMaxLength}
                  placeholder="이름"
                  isInvalid={Boolean(vm.contactNameError)}
                  onChange={(event) => vm.changeContactName(event.target.value)}
                />
              </FormField>
              <FormField
                label="연락처"
                htmlFor="vd-phone"
                isRequired
                error={vm.phoneError}
                hint="숫자와 하이픈(-)"
              >
                <InputBox
                  id="vd-phone"
                  type="tel"
                  value={vm.phone}
                  maxLength={vm.phoneMaxLength}
                  placeholder="02-0000-0000"
                  isInvalid={Boolean(vm.phoneError)}
                  onChange={(event) => vm.changePhone(event.target.value)}
                />
              </FormField>
            </div>

            <div className={styles.row}>
              <FormField
                label="발주 수신 이메일"
                htmlFor="vd-email"
                labelNote="(선택)"
                error={vm.orderEmailError}
                hint="PO 확정 시 발주서 발송 대상"
              >
                <InputBox
                  id="vd-email"
                  type="email"
                  value={vm.orderEmail}
                  maxLength={vm.orderEmailMaxLength}
                  placeholder="order@example.co.kr"
                  isInvalid={Boolean(vm.orderEmailError)}
                  onChange={(event) => vm.changeOrderEmail(event.target.value)}
                />
              </FormField>
              <FormField
                label="결제 조건"
                htmlFor="vd-terms"
                labelNote="(선택)"
                error={vm.paymentTermsError}
              >
                <Select
                  id="vd-terms"
                  aria-label="결제 조건"
                  size="lg"
                  options={vm.paymentTermsOptions}
                  value={vm.paymentTerms}
                  isInvalid={Boolean(vm.paymentTermsError)}
                  onValueChange={vm.changePaymentTerms}
                />
              </FormField>
            </div>

            <FormField
              label="주소"
              htmlFor="vd-address"
              labelNote="(선택)"
              error={vm.addressError}
              counter={vm.addressCounter}
            >
              <InputBox
                id="vd-address"
                value={vm.address}
                maxLength={vm.addressMaxLength}
                placeholder="도로명/지번 주소"
                isInvalid={Boolean(vm.addressError)}
                onChange={(event) => vm.changeAddress(event.target.value)}
              />
            </FormField>

            <FormField
              label="메모"
              htmlFor="vd-memo"
              labelNote="(선택)"
              error={vm.memoError}
              counter={vm.memoCounter}
            >
              <TextArea
                id="vd-memo"
                value={vm.memo}
                maxLength={vm.memoMaxLength}
                placeholder="납기 특이사항 등"
                isInvalid={Boolean(vm.memoError)}
                onChange={(event) => vm.changeMemo(event.target.value)}
              />
            </FormField>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={vm.isDiscardOpen}
        title={vm.discardTitle}
        description={vm.discardDescription}
        cancelLabel="계속 작성"
        confirmLabel="닫기"
        tone="danger"
        onConfirm={vm.discardAndClose}
        onClose={vm.keepEditing}
      />
    </>
  )
}
