import type { SalesOrderDetail } from '@/features/salesOrders/model/salesOrder.types'
import { useSalesOrderApproveModalViewModel } from '@/features/salesOrders/viewmodel/useSalesOrderApproveModalViewModel'
import { Button, Modal } from '@/shared/ui'
import styles from './SalesOrderApproveModal.module.css'

type SalesOrderApproveModalProps = {
  order: SalesOrderDetail
  onClose: () => void
}

// 발주 요청 승인 (= 출고, 재고 차감). 출고 창고는 지점 담당 창고로 고정
export function SalesOrderApproveModal({ order, onClose }: SalesOrderApproveModalProps) {
  const vm = useSalesOrderApproveModalViewModel({ order, onClose })

  return (
    <Modal
      isOpen
      size="sm"
      title={`발주 요청 승인 ${vm.orderNumber}`}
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
            승인
          </Button>
        </div>
      }
    >
      <div className={styles.body}>
        <dl className={styles.summary}>
          <div className={styles.field}>
            <dt className={styles.label}>요청 지점</dt>
            <dd className={styles.value}>{vm.branchName}</dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>출고 창고</dt>
            <dd className={styles.value}>
              {vm.shippingWarehouseName}
              <span className={styles.sub}>지점 담당 창고, 변경 불가</span>
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>승인 품목</dt>
            <dd className={styles.value}>
              {vm.lineCountText}
              <span className={styles.sub}>요청 수량 그대로 승인</span>
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>승인 합계</dt>
            <dd className={styles.value}>{vm.totalQuantityText}</dd>
          </div>
        </dl>

        <p className={styles.help}>
          승인하면 출고 창고 재고가 바로 차감(출고)되고 APPROVED로 바뀝니다. 지점에는 도착 대기로
          표시되며, 별도 출고 처리 단계는 없습니다.
        </p>

        {vm.errorMessage && (
          <div className={styles.error} role="alert">
            <p>{vm.errorMessage}</p>
            {vm.shortLines.length > 0 && (
              <ul className={styles.shortList}>
                {vm.shortLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}
