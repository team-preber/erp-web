import { AlertDialog } from '@base-ui/react/alert-dialog'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/Button/Button'
import styles from './ConfirmDialog.module.css'

type ConfirmDialogProps = {
  isOpen: boolean
  title: string
  description: ReactNode
  confirmLabel: string
  cancelLabel?: string
  tone?: 'primary' | 'danger'
  isPending?: boolean
  onConfirm: () => void
  onClose: () => void
}

// 파괴적 동작 전에 결과를 설명하고 확인받는 대화상자 (Base UI AlertDialog)
export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel = '취소',
  tone = 'primary',
  isPending = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  // 3. 핸들러
  // 처리 중에는 ESC로도 닫히지 않게 막는다 (중복 처리 · 결과 놓침 방지)
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isPending) onClose()
  }

  // 5. JSX
  return (
    <AlertDialog.Root open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={styles.backdrop} />
        <AlertDialog.Popup className={styles.popup}>
          <AlertDialog.Title className={styles.title}>{title}</AlertDialog.Title>
          <AlertDialog.Description render={<div />} className={styles.description}>
            {description}
          </AlertDialog.Description>
          <div className={styles.actions}>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              disabled={isPending}
              onClick={onClose}
            >
              {cancelLabel}
            </Button>
            <Button
              type="button"
              variant={tone}
              size="lg"
              isLoading={isPending}
              onClick={onConfirm}
            >
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
