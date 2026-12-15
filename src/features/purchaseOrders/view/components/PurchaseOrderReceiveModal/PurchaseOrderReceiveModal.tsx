import type { PurchaseOrderDetail } from '@/features/purchaseOrders/model/purchaseOrder.types'
import { usePurchaseOrderReceiveModalViewModel } from '@/features/purchaseOrders/viewmodel/usePurchaseOrderReceiveModalViewModel'
import { Button, FormField, InputBox, Modal, TextArea } from '@/shared/ui'
import styles from './PurchaseOrderReceiveModal.module.css'

type PurchaseOrderReceiveModalProps = {
  order: PurchaseOrderDetail
  onClose: () => void
}

// 입고 처리 (부분 입고 x, 발주 수량 그대로 전량 입고)
export function PurchaseOrderReceiveModal({ order, onClose }: PurchaseOrderReceiveModalProps) {
  const vm = usePurchaseOrderReceiveModalViewModel({ order, onClose })

  return (
    <Modal
      isOpen
      size="lg"
      title="입고 처리"
      titleAside={<span className={styles.orderNumber}>{vm.orderNumber}</span>}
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
            닫기
          </Button>
          <Button type="button" size="lg" isLoading={vm.isBusy} onClick={vm.submit}>
            입고 확인
          </Button>
        </div>
      }
    >
      <div className={styles.form}>
        <p className={styles.notice}>
          발주 수량이 그대로 입고됩니다. 품목과 수량, 포장 상태를 검수한 뒤 확인하세요.
        </p>

        <FormField
          label="입고 일자"
          htmlFor="po-receipt-date"
          isRequired
          error={vm.receiptDateError}
          hint={`확정일(${vm.minDate})부터 오늘까지`}
          className={styles.dateField}
        >
          <InputBox
            id="po-receipt-date"
            type="date"
            min={vm.minDate}
            max={vm.maxDate}
            isInvalid={Boolean(vm.receiptDateError)}
            disabled={vm.isBusy}
            {...vm.receiptDateField}
          />
        </FormField>

        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.th}>
                부품
              </th>
              <th scope="col" className={styles.thUnit}>
                단위
              </th>
              <th scope="col" className={styles.thNumber}>
                입고 수량
              </th>
              <th scope="col" className={styles.thNumber}>
                현재고
              </th>
              <th scope="col" className={styles.thNumber}>
                입고 후 예상
              </th>
            </tr>
          </thead>
          <tbody>
            {vm.rows.map((row) => (
              <tr key={row.key}>
                <td className={styles.td}>{row.itemName}</td>
                <td className={styles.td}>{row.unit}</td>
                <td className={styles.tdNumber}>
                  <strong>{row.quantityText}</strong>
                </td>
                <td className={styles.tdNumber}>{row.stockText}</td>
                <td className={styles.tdAfter}>{row.afterText}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className={styles.sum}>
          <span>입고 수량 합계 (= 발주 수량)</span>
          <strong className={styles.sumValue}>{vm.totalQuantityText}</strong>
        </div>

        <FormField
          label="메모"
          htmlFor="po-receipt-memo"
          labelNote="(선택)"
          error={vm.receiptMemoError}
          counter={vm.memoCounter}
        >
          <TextArea
            id="po-receipt-memo"
            rows={2}
            maxLength={vm.memoMaxLength}
            placeholder="검수 결과, 포장 상태 등"
            isInvalid={Boolean(vm.receiptMemoError)}
            disabled={vm.isBusy}
            {...vm.receiptMemoField}
          />
        </FormField>

        <p className={styles.help}>
          확인하면 RECEIVED로 바뀌고 납품 창고 재고가 늘어나며, 품목마다 입고 이력이 남습니다.
        </p>
      </div>
    </Modal>
  )
}
