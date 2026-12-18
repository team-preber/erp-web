import type { SalesOrderDetail } from '@/features/salesOrders/model/salesOrder.types'
import { useSalesOrderRejectModalViewModel } from '@/features/salesOrders/viewmodel/useSalesOrderRejectModalViewModel'
import { Button, FormField, Modal, Select, TextArea } from '@/shared/ui'
import styles from './SalesOrderRejectModal.module.css'

type SalesOrderRejectModalProps = {
  order: SalesOrderDetail
  hasShortage: boolean
  onClose: () => void
}

// 발주 요청 거절 (사유 필수, 기타면 메모 필수)
export function SalesOrderRejectModal({ order, hasShortage, onClose }: SalesOrderRejectModalProps) {
  const vm = useSalesOrderRejectModalViewModel({ order, hasShortage, onClose })

  return (
    <Modal
      isOpen
      size="sm"
      title={`거절 사유 ${vm.orderNumber}`}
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
            거절 확정
          </Button>
        </div>
      }
    >
      <div className={styles.form}>
        <p className={styles.description}>
          REJECTED로 바뀌며 되돌릴 수 없습니다. 사유는 변경 이력에 남습니다.
        </p>
        <FormField
          label="사유"
          htmlFor="so-reject-reason"
          isRequired
          error={vm.reasonError}
          hint={
            vm.isReasonSuggested
              ? "가용 재고 부족 라인이 있어 '재고 부족'을 먼저 골라 두었습니다"
              : undefined
          }
        >
          <Select
            id="so-reject-reason"
            aria-label="거절 사유"
            size="lg"
            options={vm.reasonOptions}
            value={vm.reasonCode}
            isInvalid={Boolean(vm.reasonError)}
            disabled={vm.isBusy}
            onValueChange={vm.changeReasonCode}
          />
        </FormField>
        <FormField
          label="메모"
          htmlFor="so-reject-memo"
          labelNote={vm.memoLabelNote}
          isRequired={vm.isMemoRequired}
          error={vm.memoError}
          counter={vm.memoCounter}
        >
          <TextArea
            id="so-reject-memo"
            rows={3}
            maxLength={vm.memoMaxLength}
            placeholder="요청 지점에 전달할 내용"
            isInvalid={Boolean(vm.memoError)}
            disabled={vm.isBusy}
            {...vm.memoField}
          />
        </FormField>
      </div>
    </Modal>
  )
}
