import clsx from 'clsx'
import { ArrowRight, Search, X } from 'lucide-react'
import { Link } from 'react-router'
import { PurchaseOrderItemPicker } from '@/features/purchaseOrders/view/components/PurchaseOrderItemPicker/PurchaseOrderItemPicker'
import { usePurchaseOrderCreateViewModel } from '@/features/purchaseOrders/viewmodel/usePurchaseOrderCreateViewModel'
import {
  Button,
  ConfirmDialog,
  FormField,
  InputBox,
  Modal,
  SearchSelect,
  Select,
  TextArea,
} from '@/shared/ui'
import styles from './PurchaseOrderCreatePage.module.css'

export function PurchaseOrderCreatePage() {
  const vm = usePurchaseOrderCreateViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <nav className={styles.breadcrumb} aria-label="경로">
            <Link to={vm.listHref} className={styles.breadcrumbLink}>
              구매 주문
            </Link>
            <span aria-hidden>›</span>
            <span>신규 등록</span>
          </nav>
          <h1 className={styles.title}>구매 주문 등록</h1>
        </div>
        <span className={styles.owner}>담당자, {vm.userName} / 본사</span>
      </div>

      <section className={styles.card} aria-labelledby="po-create-info">
        <div className={styles.cardHeader}>
          <h2 id="po-create-info" className={styles.cardTitle}>
            주문 정보
          </h2>
        </div>
        <div className={styles.infoGrid}>
          <FormField label="공급사" htmlFor="po-create-vendor" isRequired error={vm.vendorError}>
            <SearchSelect
              id="po-create-vendor"
              aria-label="공급사"
              options={vm.vendorOptions}
              value={vm.vendorId}
              onValueChange={vm.changeVendor}
              searchPlaceholder="공급사명 또는 코드 검색"
              emptyText="일치하는 공급사가 없습니다"
              isLoading={vm.isVendorLoading}
              isError={vm.isVendorError}
              isInvalid={Boolean(vm.vendorError)}
              disabled={vm.isBusy}
            />
          </FormField>
          {/* 공급사에서 납품 창고로 물품이 들어온다는 흐름 표시 */}
          <div className={styles.flowArrow} aria-hidden>
            <span className={styles.flowArrowSpacer}>&nbsp;</span>
            <span className={styles.flowArrowIcon}>
              <ArrowRight className={styles.buttonIcon} />
            </span>
          </div>
          <FormField
            label="납품 창고"
            htmlFor="po-create-warehouse"
            isRequired
            error={vm.warehouseError}
          >
            <Select
              id="po-create-warehouse"
              options={vm.warehouseOptions}
              value={vm.warehouseId}
              onValueChange={vm.changeWarehouse}
              isInvalid={Boolean(vm.warehouseError)}
              disabled={vm.isBusy}
            />
          </FormField>
          <FormField label="도착 희망일" htmlFor="po-create-eta" isRequired error={vm.etaError}>
            <InputBox
              id="po-create-eta"
              type="date"
              min={vm.etaMin}
              max={vm.etaMax}
              isInvalid={Boolean(vm.etaError)}
              disabled={vm.isBusy}
              {...vm.etaField}
            />
          </FormField>
          <FormField
            label="메모"
            htmlFor="po-create-memo"
            className={styles.lastColumn}
            labelNote="(선택)"
            error={vm.memoError}
            counter={vm.memoCounter}
          >
            <TextArea
              id="po-create-memo"
              rows={1}
              className={styles.memo}
              maxLength={vm.memoMaxLength}
              placeholder="배송 요청사항, 결제 조건 등"
              isInvalid={Boolean(vm.memoError)}
              disabled={vm.isBusy}
              {...vm.memoField}
            />
          </FormField>
        </div>
      </section>

      <section className={clsx(styles.card, styles.linesCard)} aria-labelledby="po-create-lines">
        <div className={styles.cardHeader}>
          <div className={styles.cardTitleGroup}>
            <h2 id="po-create-lines" className={styles.cardTitle}>
              주문 품목
            </h2>
            <span className={styles.countBadge}>{vm.lineCountText}</span>
            {vm.linesError && (
              <span className={styles.linesError} role="alert">
                {vm.linesError}
              </span>
            )}
          </div>
          <div className={styles.cardTitleGroup}>
            {!vm.hasWarehouse && (
              <span className={styles.needWarehouse}>
                납품 창고를 먼저 선택해야 부품을 검색할 수 있습니다
              </span>
            )}
            <Button type="button" disabled={vm.isAddDisabled} onClick={vm.openAddPicker}>
              <Search className={styles.buttonIcon} aria-hidden />
              부품 추가
            </Button>
          </div>
        </div>

        {/* 라인이 많아지면 페이지가 아니라 이 영역만 스크롤 (머리글 고정) */}
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col" className={styles.th}>
                  부품 <span className={styles.required}>*</span>
                </th>
                <th scope="col" className={clsx(styles.th, styles.colUnit)}>
                  단위
                </th>
                <th scope="col" className={clsx(styles.th, styles.colStock, styles.right)}>
                  현재고
                </th>
                <th scope="col" className={clsx(styles.th, styles.colInput, styles.right)}>
                  수량 <span className={styles.required}>*</span>
                </th>
                <th scope="col" className={clsx(styles.th, styles.colAfter, styles.right)}>
                  구매 후 예상 재고
                </th>
                <th scope="col" className={clsx(styles.th, styles.colInput, styles.right)}>
                  단가 (₩) <span className={styles.required}>*</span>
                </th>
                <th scope="col" className={clsx(styles.th, styles.colAmount, styles.right)}>
                  금액
                </th>
                <th scope="col" className={clsx(styles.th, styles.colRemove)}>
                  <span className={styles.srOnly}>삭제</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {vm.rows.map((row, index) => (
                <tr key={row.key}>
                  <td className={styles.td}>
                    <div className={styles.part}>
                      <span className={styles.partText}>
                        <span className={styles.itemName}>{row.itemName}</span>
                        <span className={styles.itemSku}>{row.itemSku}</span>
                      </span>
                      <button
                        type="button"
                        className={styles.changeButton}
                        disabled={vm.isBusy}
                        onClick={() => vm.openChangePicker(index)}
                      >
                        <Search className={styles.changeIcon} aria-hidden />
                        변경
                      </button>
                    </div>
                  </td>
                  <td className={clsx(styles.td, styles.muted)}>{row.unit}</td>
                  <td className={clsx(styles.td, styles.right)}>
                    <span className={clsx(styles.strong, row.isStockShort && styles.danger)}>
                      {row.stockText}
                    </span>
                    <span className={styles.subText}>{row.safetyText}</span>
                  </td>
                  <td className={styles.td}>
                    <InputBox
                      aria-label={`${row.itemName} 수량`}
                      inputMode="numeric"
                      align="right"
                      maxLength={9}
                      value={row.quantity}
                      isInvalid={Boolean(row.quantityError)}
                      disabled={vm.isBusy}
                      onChange={(event) => vm.changeQuantity(index, event.target.value)}
                    />
                    {row.quantityError && <p className={styles.cellError}>{row.quantityError}</p>}
                  </td>
                  <td className={clsx(styles.td, styles.right)}>
                    <span
                      className={clsx(
                        styles.strong,
                        row.isAfterShort ? styles.warning : styles.success,
                      )}
                    >
                      {row.afterText}
                    </span>
                    <span className={clsx(styles.subText, row.isAfterShort && styles.warning)}>
                      {row.afterNote}
                    </span>
                  </td>
                  <td className={styles.td}>
                    <InputBox
                      aria-label={`${row.itemName} 단가`}
                      inputMode="numeric"
                      align="right"
                      maxLength={10}
                      value={row.unitPrice}
                      isInvalid={Boolean(row.unitPriceError)}
                      disabled={vm.isBusy}
                      onChange={(event) => vm.changeUnitPrice(index, event.target.value)}
                    />
                    {row.unitPriceError && <p className={styles.cellError}>{row.unitPriceError}</p>}
                  </td>
                  <td className={clsx(styles.td, styles.right)}>
                    <span className={styles.amount}>{row.amountText}</span>
                  </td>
                  <td className={clsx(styles.td, styles.center)}>
                    <button
                      type="button"
                      className={styles.removeButton}
                      aria-label={`${row.itemName} 삭제`}
                      disabled={vm.isBusy}
                      onClick={() => vm.removeLine(index)}
                    >
                      <X aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {vm.rows.length === 0 && (
            <p className={styles.empty}>'부품 추가'로 주문할 부품을 넣으세요.</p>
          )}
        </div>

        <div className={styles.totals}>
          <span>
            총 품목 수 <strong className={styles.totalValue}>{vm.totalLineText}</strong>종
          </span>
          <span>
            총 수량 <strong className={styles.totalValue}>{vm.totalQuantityText}</strong>
          </span>
          <span className={styles.totalAmountLabel}>총 금액 (VAT 별도)</span>
          <strong className={styles.totalAmount}>{vm.totalAmountText}</strong>
        </div>
      </section>

      <div className={styles.actionBar}>
        {vm.submitError && (
          <p className={styles.submitError} role="alert">
            {vm.submitError}
          </p>
        )}
        <div className={styles.actionButtons}>
          <Link to={vm.listHref} className={styles.cancelLink}>
            취소
          </Link>
          <Button type="button" size="lg" isLoading={vm.isBusy} onClick={vm.submit}>
            등록
          </Button>
        </div>
      </div>

      {vm.picker && (
        <PurchaseOrderItemPicker
          warehouseId={vm.picker.warehouseId}
          mode={vm.picker.mode}
          excludeItemIds={vm.picker.excludeItemIds}
          onPick={vm.pickItems}
          onClose={vm.closePicker}
        />
      )}

      <ConfirmDialog
        isOpen={vm.isWarehouseChangeOpen}
        title="납품 창고를 바꿀까요?"
        description="창고를 바꾸면 현재고 기준이 달라져 담은 품목이 모두 지워집니다."
        confirmLabel="바꾸기"
        tone="danger"
        onConfirm={vm.confirmWarehouseChange}
        onClose={vm.cancelWarehouseChange}
      />
      <ConfirmDialog
        isOpen={vm.isLeaveOpen}
        title="작성 중인 내용이 사라집니다"
        description="페이지를 나가면 입력한 내용이 저장되지 않습니다."
        confirmLabel="나가기"
        cancelLabel="계속 작성"
        tone="danger"
        onConfirm={vm.confirmLeave}
        onClose={vm.cancelLeave}
      />
      <Modal
        isOpen={vm.isDoneOpen}
        size="sm"
        title="등록 완료"
        onRequestClose={vm.goList}
        footer={
          <div className={styles.doneActions}>
            <Button type="button" size="lg" onClick={vm.goList}>
              목록으로
            </Button>
          </div>
        }
      >
        <p className={styles.doneText}>
          <span className={styles.doneNumber}>{vm.createdOrderNumber}</span>, 제출 상태로
          등록되었습니다. 상세에서 확정하면 발주가 진행됩니다.
        </p>
      </Modal>
    </div>
  )
}
