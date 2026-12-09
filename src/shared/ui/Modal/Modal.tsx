import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import clsx from 'clsx'
import styles from './Modal.module.css'

type ModalSize = 'sm' | 'md' | 'lg' | 'xl'

type ModalProps = {
  isOpen: boolean
  title: string
  /** 폭. sm 560(작은 폼) · md 640(큰 폼, 기본) · lg 760 · xl 1000 */
  size?: ModalSize
  /** 제목 옆에 붙는 화면 ID · 상태 배지 등 */
  titleAside?: ReactNode
  /** X · ESC · 배경 클릭으로 닫으려 할 때. 실제로 닫을지는 호출한 쪽이 정한다 (작성 취소 확인 등) */
  onRequestClose: () => void
  /** 처리 중이면 X · ESC · 배경 클릭을 막는다 */
  isCloseDisabled?: boolean
  footer: ReactNode
  children: ReactNode
}

/** 화면 위에 여는 모달 (Base UI Dialog). 폭은 size로 정하고, 본문 · 하단 버튼 영역으로 나뉜다 */
export function Modal({
  isOpen,
  title,
  size = 'md',
  titleAside,
  onRequestClose,
  isCloseDisabled = false,
  footer,
  children,
}: ModalProps) {
  // 3. 핸들러
  // 열림 상태는 호출한 쪽이 갖고 있어서, 닫힘 요청만 전달한다
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isCloseDisabled) onRequestClose()
  }

  // 5. JSX
  return (
    <Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className={styles.backdrop} />
        <Dialog.Popup className={clsx(styles.popup, styles[size])}>
          <div className={styles.header}>
            <div className={styles.titleGroup}>
              <Dialog.Title className={styles.title}>{title}</Dialog.Title>
              {titleAside}
            </div>
            <Dialog.Close className={styles.close} aria-label="닫기" disabled={isCloseDisabled}>
              <X aria-hidden />
            </Dialog.Close>
          </div>
          <div className={styles.body}>{children}</div>
          <div className={styles.footer}>{footer}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
