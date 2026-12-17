import type { SalesOrderDetail } from '@/features/salesOrders/model/salesOrder.types'
import { useSalesOrderCancelModalViewModel } from '@/features/salesOrders/viewmodel/useSalesOrderCancelModalViewModel'
import { Button, FormField, Modal, Select, TextArea } from '@/shared/ui'
import styles from './SalesOrderCancelModal.module.css'

type SalesOrderCancelModalProps = {
  order: SalesOrderDetail
  onClose: () => void
}

// 발주 요청 취소 (본사 · 지점 공용). 사유 필수, 기타면 메모 필수, 되돌릴 수 없음
export function SalesOrderCancelModal({ order, onClose }: SalesOrderCancelModalProps) {
  const vm = useSalesOrderCancelModalViewModel({ order, onClose })

  return (
    <Modal
      isOpen
      size="sm"
      title="발주 요청 취소"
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
            요청 취소
          </Button>
        </div>
      }
    >
      <div className={styles.form}>
        <p className={styles.orderNumber}>{vm.orderNumber}</p>
        <p className={styles.warning}>
          CANCELED로 바뀌며 되돌릴 수 없습니다. 사유는 변경 이력에 남습니다.
        </p>

        <FormField label="취소 사유" htmlFor="so-cancel-reason" isRequired error={vm.reasonError}>
          <Select
            id="so-cancel-reason"
            size="lg"
            options={vm.reasonOptions}
            value={vm.reasonCode}
            disabled={vm.isBusy}
            isInvalid={Boolean(vm.reasonError)}
            onValueChange={vm.changeReason}
          />
        </FormField>

        <FormField
          label="메모"
          htmlFor="so-cancel-memo"
          isRequired={vm.isMemoRequired}
          labelNote={vm.isMemoRequired ? '기타 선택 시 필수' : '(선택)'}
          error={vm.memoError}
          counter={vm.memoCounter}
        >
          <TextArea
            id="so-cancel-memo"
            rows={3}
            maxLength={vm.memoMaxLength}
            placeholder="취소 사유를 자세히 적어 주세요"
            isInvalid={Boolean(vm.memoError)}
            disabled={vm.isBusy}
            {...vm.memoField}
          />
        </FormField>

        <p className={styles.help}>{vm.help}</p>
      </div>
    </Modal>
  )
}
