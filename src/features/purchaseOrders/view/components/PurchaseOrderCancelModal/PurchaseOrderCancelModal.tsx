import type { PurchaseOrderDetail } from '@/features/purchaseOrders/model/purchaseOrder.types'
import { usePurchaseOrderCancelModalViewModel } from '@/features/purchaseOrders/viewmodel/usePurchaseOrderCancelModalViewModel'
import { Button, FormField, Modal, TextArea } from '@/shared/ui'
import styles from './PurchaseOrderCancelModal.module.css'

type PurchaseOrderCancelModalProps = {
  order: PurchaseOrderDetail
  onClose: () => void
}

// 구매 주문 취소 (사유 필수, 되돌리기 x)
export function PurchaseOrderCancelModal({ order, onClose }: PurchaseOrderCancelModalProps) {
  const vm = usePurchaseOrderCancelModalViewModel({ order, onClose })

  return (
    <Modal
      isOpen
      size="sm"
      title="구매 주문을 취소할까요?"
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
          <Button
            type="button"
            variant="danger"
            size="lg"
            isLoading={vm.isBusy}
            onClick={vm.submit}
          >
            주문 취소
          </Button>
        </div>
      }
    >
      <div className={styles.form}>
        <p className={styles.description}>
          <span className={styles.orderNumber}>{vm.orderNumber}</span>, CANCELED로 바뀌며 되돌릴 수
          없습니다.
        </p>
        <FormField
          label="취소 사유"
          htmlFor="po-cancel-reason"
          isRequired
          error={vm.reasonError}
          counter={vm.reasonCounter}
        >
          <TextArea
            id="po-cancel-reason"
            rows={3}
            maxLength={vm.reasonMaxLength}
            placeholder="취소 사유를 입력하세요"
            isInvalid={Boolean(vm.reasonError)}
            disabled={vm.isBusy}
            {...vm.reasonField}
          />
        </FormField>
        <p className={styles.help}>
          DRAFT, 또는 입고 전 CONFIRMED만 취소할 수 있으며 재고에는 영향이 없습니다. 내용을 잘못
          등록했다면 취소한 뒤 다시 등록하세요.
        </p>
      </div>
    </Modal>
  )
}
