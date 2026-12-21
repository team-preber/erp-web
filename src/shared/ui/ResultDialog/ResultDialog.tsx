import { AlertDialog } from '@base-ui/react/alert-dialog'
import { CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import styles from './ResultDialog.module.css'

type ResultDialogProps = {
  isOpen: boolean
  /** 가운데 크게 보이는 결과 문구 (예: 출고 등록 완료) */
  title: string
  /** 구분선 아래 오른쪽 버튼들 */
  actions: ReactNode
  /** ESC로 닫을 때 */
  onClose: () => void
}

// 처리 결과 안내 (초록 체크 + 결과 문구 가운데 + 구분선 + 버튼). 제목줄 · X 버튼 없이 버튼으로만 닫는다
export function ResultDialog({ isOpen, title, actions, onClose }: ResultDialogProps) {
  // 3. 핸들러
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) onClose()
  }

  // 5. JSX
  return (
    <AlertDialog.Root open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={styles.backdrop} />
        <AlertDialog.Popup className={styles.popup}>
          <div className={styles.result}>
            <CircleCheck className={styles.icon} aria-hidden />
            <AlertDialog.Title className={styles.title}>{title}</AlertDialog.Title>
          </div>
          <div role="separator" className={styles.separator} />
          <div className={styles.actions}>{actions}</div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
