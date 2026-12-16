import { ConfirmDialog } from '@/shared/ui'
import styles from './VendorStatusDialog.module.css'

type VendorStatusDialogProps = {
  isOpen: boolean
  code: string
  name: string
  // 지금 상태. 활성이면 비활성화, 비활성이면 활성화를 묻는다
  isActive: boolean
  isPending: boolean
  onConfirm: () => void
  onClose: () => void
}

// 공급사 비활성화, 활성화 확인창 (목록, 상세 공통)
export function VendorStatusDialog({
  isOpen,
  code,
  name,
  isActive,
  isPending,
  onConfirm,
  onClose,
}: VendorStatusDialogProps) {
  return (
    <ConfirmDialog
      isOpen={isOpen}
      title={isActive ? '공급사를 비활성화할까요?' : '공급사를 활성화할까요?'}
      description={
        <>
          <p className={styles.target}>
            {name} <span className={styles.code}>({code})</span>
          </p>
          {isActive && (
            <ul className={styles.notes}>
              <li>진행 중인 구매 주문은 그대로 유지됩니다</li>
              <li>작성 중(DRAFT) 주문은 확정할 수 없게 됩니다</li>
              <li>구매 주문 등록의 공급사 선택 목록에서 숨겨집니다 (신규 발주 차단)</li>
              <li>삭제가 아닌 상태 전환이며 언제든 다시 활성화할 수 있습니다</li>
            </ul>
          )}
        </>
      }
      confirmLabel={isActive ? '비활성화' : '활성화'}
      tone={isActive ? 'danger' : 'primary'}
      isPending={isPending}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  )
}
