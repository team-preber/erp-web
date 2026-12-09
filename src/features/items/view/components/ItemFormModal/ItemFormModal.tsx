import clsx from 'clsx'
import { Info } from 'lucide-react'
import {
  useItemFormViewModel,
  type ItemFormTarget,
} from '@/features/items/viewmodel/useItemFormViewModel'
import {
  Badge,
  Button,
  ConfirmDialog,
  ErrorState,
  FormField,
  InputBox,
  Modal,
  Select,
  TextArea,
} from '@/shared/ui'
import styles from './ItemFormModal.module.css'

type ItemFormModalProps = {
  target: ItemFormTarget
  onClose: () => void
  onCreated: () => void
}

// 추가,상세,편집을 모달 하나로
// mode에 따라 본문,하단 버튼만 바꾼다
export function ItemFormModal({ target, onClose, onCreated }: ItemFormModalProps) {
  const vm = useItemFormViewModel({ target, onClose, onCreated })

  const footer = (
    <>
      {!vm.isCreate && vm.canWrite && vm.statusBadge && (
        // 위험 동작이라 주 버튼과 떨어진 왼쪽에 둔다
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className={vm.statusBadge.isActive ? styles.deactivateButton : styles.activateButton}
          disabled={vm.isBusy}
          onClick={vm.requestStatusChange}
        >
          {vm.statusBadge.isActive ? '비활성화' : '활성화'}
        </Button>
      )}
      <span className={styles.noChange}>{vm.isNoChange ? '변경된 내용이 없습니다' : ''}</span>
      <Button type="button" variant="secondary" size="lg" disabled={vm.isBusy} onClick={vm.cancel}>
        {vm.cancelLabel}
      </Button>
      {vm.canWrite && (
        <Button
          type="button"
          size="lg"
          isLoading={vm.isPrimaryLoading}
          disabled={vm.isBusy || (!vm.isCreate && !vm.detail)}
          onClick={vm.submit}
        >
          {vm.primaryLabel}
        </Button>
      )}
    </>
  )

  return (
    <>
      <Modal
        isOpen
        title={vm.title}
        titleAside={
          <>
            {vm.statusBadge && (
              <Badge tone={vm.statusBadge.isActive ? 'success' : 'neutral'}>
                {vm.statusBadge.label}
              </Badge>
            )}
          </>
        }
        onRequestClose={vm.requestClose}
        isCloseDisabled={vm.isBusy}
        footer={footer}
      >
        {vm.isDetailLoading && (
          <div className={styles.skeleton} aria-label="부품 정보를 불러오는 중" />
        )}
        {vm.isDetailError && (
          <ErrorState message="부품 정보를 불러오지 못했습니다" onRetry={vm.retryDetail} />
        )}

        {vm.isView && vm.detail && (
          <dl className={styles.detail}>
            <div className={styles.detailItem}>
              <dt>부품코드</dt>
              <dd className={styles.code}>{vm.detail.sku}</dd>
            </div>
            <div className={styles.detailItem}>
              <dt>단위</dt>
              <dd>{vm.detail.unit}</dd>
            </div>
            <div className={clsx(styles.detailItem, styles.span2)}>
              <dt>부품명</dt>
              <dd className={styles.strong}>{vm.detail.name}</dd>
            </div>
            <div className={styles.detailItem}>
              <dt>대분류</dt>
              <dd>{vm.detail.rootCategoryName}</dd>
            </div>
            <div className={styles.detailItem}>
              <dt>중분류</dt>
              <dd>{vm.detail.subCategoryName}</dd>
            </div>
            <div className={styles.detailItem}>
              <dt>안전재고 기본</dt>
              <dd className={styles.numeric}>{vm.detail.safetyQuantityText}</dd>
            </div>
            <div className={styles.detailItem}>
              <dt>
                단가 <span className={styles.dtNote}>(VAT 별도)</span>
              </dt>
              <dd className={styles.numeric}>{vm.detail.unitPriceText}</dd>
            </div>
            <div className={clsx(styles.detailItem, styles.span2)}>
              <dt>설명/메모</dt>
              <dd className={styles.description}>{vm.detail.description}</dd>
            </div>
            <div className={clsx(styles.divider, styles.span2)} />
            <div className={styles.detailItem}>
              <dt>등록일</dt>
              <dd className={styles.muted}>{vm.detail.createdText}</dd>
            </div>
            <div className={styles.detailItem}>
              <dt>수정일</dt>
              <dd className={styles.muted}>{vm.detail.updatedText}</dd>
            </div>
          </dl>
        )}

        {(vm.isCreate || (vm.isEdit && vm.detail)) && (
          <form className={styles.form} noValidate onSubmit={(event) => event.preventDefault()}>
            <FormField
              className={styles.span2}
              label="부품코드"
              htmlFor="im02-code"
              isRequired={vm.isCreate}
              error={vm.errors.code}
              hint={vm.codeHint}
            >
              <InputBox
                id="im02-code"
                isMonospace
                maxLength={20}
                placeholder="예: ENG-OIL-5W30-1L"
                value={vm.values.code}
                readOnly={vm.isCodeLocked}
                isInvalid={Boolean(vm.errors.code)}
                aria-describedby="im02-code-message"
                onChange={(event) => vm.changeCode(event.target.value)}
                onBlur={vm.blurCode}
              />
            </FormField>

            <FormField
              className={styles.span2}
              label="부품명"
              htmlFor="im02-name"
              isRequired
              error={vm.errors.name}
              hint="1~100자"
              counter={vm.nameCounter}
            >
              <InputBox
                id="im02-name"
                maxLength={100}
                placeholder="부품명 입력"
                value={vm.values.name}
                disabled={vm.isBusy}
                isInvalid={Boolean(vm.errors.name)}
                aria-describedby="im02-name-message"
                onChange={(event) => vm.changeName(event.target.value)}
              />
            </FormField>

            <FormField
              label="대분류"
              htmlFor="im02-root"
              isRequired
              error={vm.errors.rootCategoryId || vm.categoryLoadError}
            >
              <Select
                id="im02-root"
                size="lg"
                options={vm.rootCategoryOptions}
                value={vm.values.rootCategoryId}
                disabled={vm.isCategoryDisabled}
                isInvalid={Boolean(vm.errors.rootCategoryId)}
                onValueChange={vm.changeRootCategory}
              />
            </FormField>
            <FormField
              label="중분류"
              labelNote="(선택)"
              htmlFor="im02-sub"
              hint={vm.subCategoryHint}
            >
              <Select
                id="im02-sub"
                size="lg"
                options={vm.subCategoryOptions}
                value={vm.values.subCategoryId}
                disabled={vm.isSubCategoryDisabled}
                onValueChange={vm.changeSubCategory}
              />
            </FormField>
            {vm.categoryLoadError && (
              <div className={clsx(styles.span2, styles.retryRow)}>
                <Button type="button" variant="secondary" onClick={vm.retryCategories}>
                  분류 다시 불러오기
                </Button>
              </div>
            )}

            <FormField label="단위" htmlFor="im02-unit" isRequired error={vm.errors.unit}>
              <Select
                id="im02-unit"
                size="lg"
                options={vm.unitOptions}
                value={vm.values.unit}
                disabled={vm.isBusy}
                isInvalid={Boolean(vm.errors.unit)}
                onValueChange={vm.changeUnit}
              />
            </FormField>
            <FormField
              label="안전재고 기본"
              htmlFor="im02-safety"
              isRequired
              error={vm.errors.defaultSafetyQuantity}
              hint={vm.warnings.defaultSafetyQuantity || '0 이상 정수 · 부품 단위 기준'}
              hintTone={vm.warnings.defaultSafetyQuantity ? 'warning' : 'muted'}
            >
              <InputBox
                id="im02-safety"
                inputMode="numeric"
                align="right"
                placeholder="0"
                suffix={vm.unitLabel}
                value={vm.values.defaultSafetyQuantity}
                disabled={vm.isBusy}
                isInvalid={Boolean(
                  vm.errors.defaultSafetyQuantity || vm.warnings.defaultSafetyQuantity,
                )}
                aria-describedby="im02-safety-message"
                onChange={(event) => vm.changeNumber('defaultSafetyQuantity', event.target.value)}
              />
            </FormField>

            <FormField
              label="단가"
              htmlFor="im02-price"
              isRequired
              error={vm.errors.unitPrice}
              hint={vm.warnings.unitPrice || '0 이상 정수 · 원(KRW), VAT 별도'}
              hintTone={vm.warnings.unitPrice ? 'warning' : 'muted'}
            >
              <InputBox
                id="im02-price"
                inputMode="numeric"
                align="right"
                placeholder="0"
                prefix="₩"
                suffix={`원 / ${vm.unitLabel}`}
                value={vm.values.unitPrice}
                disabled={vm.isBusy}
                isInvalid={Boolean(vm.errors.unitPrice || vm.warnings.unitPrice)}
                aria-describedby="im02-price-message"
                onChange={(event) => vm.changeNumber('unitPrice', event.target.value)}
              />
            </FormField>
            <p className={styles.priceNote}>
              마스터에는 <strong>현재 단가</strong>만 보관합니다. 변경 시 기존 값을 갱신하며, 구매
              주문 라인의 기본 단가로 쓰입니다.
            </p>

            <FormField
              className={styles.span2}
              label="설명/메모"
              labelNote="(선택)"
              htmlFor="im02-description"
              error={vm.errors.description}
              counter={vm.descriptionCounter}
            >
              <TextArea
                id="im02-description"
                maxLength={500}
                placeholder="부품 설명이나 참고 사항을 입력하세요"
                value={vm.values.description}
                disabled={vm.isBusy}
                isInvalid={Boolean(vm.errors.description)}
                onChange={(event) => vm.changeDescription(event.target.value)}
              />
            </FormField>

            {vm.isEdit && vm.detail && (
              <p className={clsx(styles.span2, styles.dates)}>
                <span>
                  등록일 <span className={styles.dateValue}>{vm.detail.createdText}</span>
                </span>
                <span>
                  수정일 <span className={styles.dateValue}>{vm.detail.updatedText}</span>
                </span>
              </p>
            )}
          </form>
        )}

        {vm.isCreate && (
          <p className={styles.infoBox}>
            <Info className={styles.infoIcon} aria-hidden />
            <span>
              등록 시 <strong>활성</strong> 상태로 생성됩니다. 재고는 등록 후 재고 화면에서 창고별로
              추가합니다.
            </span>
          </p>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={vm.dialog === 'discardClose' || vm.dialog === 'discardEdit'}
        title="작성 중인 내용이 있습니다"
        description={
          vm.dialog === 'discardEdit'
            ? '편집을 취소하면 입력한 내용이 사라지고 상세 화면으로 돌아갑니다.'
            : '지금 닫으면 입력한 내용이 모두 사라집니다. 그래도 닫으시겠습니까?'
        }
        cancelLabel="계속 작성"
        confirmLabel={vm.dialog === 'discardEdit' ? '변경 폐기' : '변경 폐기 후 닫기'}
        tone="danger"
        onConfirm={vm.confirmDiscard}
        onClose={vm.closeDialog}
      />

      <ConfirmDialog
        isOpen={vm.dialog === 'save'}
        title="수정한 내용을 저장할까요?"
        description={`바뀐 항목: ${vm.changedFieldText}`}
        confirmLabel="저장"
        isPending={vm.isSaving}
        onConfirm={vm.confirmSave}
        onClose={vm.closeDialog}
      />

      <ConfirmDialog
        isOpen={vm.dialog === 'status'}
        title={vm.statusBadge?.isActive ? '부품을 비활성화할까요?' : '부품을 다시 활성화할까요?'}
        description={
          <>
            <p className={styles.dialogItem}>
              <span className={styles.code}>{vm.detail?.sku}</span> · {vm.detail?.name}
            </p>
            {vm.statusBadge?.isActive && (
              <p>비활성 부품은 새 구매 주문·발주 요청에서 선택할 수 없습니다.</p>
            )}
            {vm.hasStatusEditNote && (
              <p className={styles.editNote}>
                상태만 바뀝니다. 편집 중인 값은 저장되지 않고 입력칸에 그대로 남습니다.
              </p>
            )}
          </>
        }
        confirmLabel={vm.statusBadge?.isActive ? '비활성화' : '활성화'}
        tone={vm.statusBadge?.isActive ? 'danger' : 'primary'}
        isPending={vm.isChangingStatus}
        onConfirm={vm.confirmStatusChange}
        onClose={vm.closeDialog}
      />
    </>
  )
}
