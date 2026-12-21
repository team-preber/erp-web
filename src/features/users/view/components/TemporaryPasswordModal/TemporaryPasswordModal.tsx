import { TemporaryPasswordBox } from '@/features/users/view/components/TemporaryPasswordBox/TemporaryPasswordBox'
import { Button, Modal } from '@/shared/ui'
import styles from './TemporaryPasswordModal.module.css'

type TemporaryPasswordModalProps = {
  name: string
  employeeNo: string
  temporaryPassword: string
  onClose: () => void
}

// 비밀번호 초기화 결과 (US-01 · US-03)
export function TemporaryPasswordModal({
  name,
  employeeNo,
  temporaryPassword,
  onClose,
}: TemporaryPasswordModalProps) {
  return (
    <Modal
      isOpen
      size="sm"
      title="비밀번호 초기화 완료"
      onRequestClose={onClose}
      footer={
        <Button type="button" size="lg" onClick={onClose}>
          확인
        </Button>
      }
    >
      <div className={styles.body}>
        <p className={styles.description}>
          <strong>{name}</strong>
          <span className={styles.employeeNo}>({employeeNo})</span>의 비밀번호를 초기화했습니다.
          <br />
          사용자는 다음 로그인 때 비밀번호를 바꿔야 합니다.
        </p>
        <TemporaryPasswordBox temporaryPassword={temporaryPassword} />
      </div>
    </Modal>
  )
}
