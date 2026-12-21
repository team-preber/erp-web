import { useId } from 'react'
import { PasswordRuleList } from '@/features/auth/view/components/PasswordRuleList/PasswordRuleList'
import { useChangePasswordModalViewModel } from '@/features/auth/viewmodel/useChangePasswordModalViewModel'
import { Button, ConfirmDialog, Modal, TextField } from '@/shared/ui'
import styles from './ChangePasswordModal.module.css'

type ChangePasswordModalProps = {
  onClose: () => void
}

// MY-01에서 여는 비밀번호 변경 모달. 열려 있을 때만 그려서, 닫으면 입력값이 저절로 사라진다
export function ChangePasswordModal({ onClose }: ChangePasswordModalProps) {
  const vm = useChangePasswordModalViewModel({ onClose })
  // 하단 "변경" 버튼은 form 밖에 있어서 form 속성으로 연결한다 (Enter로도 제출되게)
  const formId = useId()

  const footer = (
    <>
      <Button
        type="button"
        variant="secondary"
        size="lg"
        disabled={vm.isSubmitting}
        onClick={vm.requestClose}
      >
        취소
      </Button>
      <Button
        type="submit"
        form={formId}
        size="lg"
        disabled={!vm.canSubmit}
        isLoading={vm.isSubmitting}
      >
        변경
      </Button>
    </>
  )

  return (
    <Modal
      isOpen
      title="비밀번호 변경"
      size="sm"
      onRequestClose={vm.requestClose}
      isCloseDisabled={vm.isSubmitting}
      footer={footer}
    >
      <form id={formId} className={styles.form} onSubmit={vm.submit} noValidate>
        <TextField
          label="현재 비밀번호"
          type="password"
          size="lg"
          placeholder="현재 비밀번호를 입력하세요"
          autoComplete="current-password"
          maxLength={vm.passwordMaxLength}
          shouldReserveMessage
          error={vm.errors.currentPassword?.message}
          {...vm.register('currentPassword')}
        />
        <TextField
          label="새 비밀번호"
          type="password"
          size="lg"
          placeholder="새 비밀번호를 입력하세요"
          autoComplete="new-password"
          maxLength={vm.passwordMaxLength}
          shouldReserveMessage
          hint="아래 규칙을 모두 충족해야 합니다"
          error={vm.errors.newPassword?.message}
          {...vm.register('newPassword')}
        />
        <TextField
          label="새 비밀번호 확인"
          type="password"
          size="lg"
          placeholder="새 비밀번호를 한 번 더 입력하세요"
          autoComplete="new-password"
          maxLength={vm.passwordMaxLength}
          shouldReserveMessage
          hint={vm.confirmHint}
          hintTone="success"
          error={vm.confirmError}
          {...vm.register('newPasswordConfirm')}
        />

        <PasswordRuleList rules={vm.passwordRules} />

        {/* 서버 오류 한 줄 자리를 항상 잡아 둔다 */}
        <p className={styles.formError} role="alert">
          {vm.errorMessage}
        </p>
      </form>

      {/* Modal 안에 두어야 ESC를 눌렀을 때 확인창만 닫힌다 */}
      <ConfirmDialog
        isOpen={vm.isDiscardConfirmOpen}
        title="작성을 취소할까요?"
        description="입력한 내용은 저장되지 않습니다."
        confirmLabel="작성 취소"
        cancelLabel="계속 작성"
        tone="danger"
        onConfirm={vm.discard}
        onClose={vm.keepEditing}
      />
    </Modal>
  )
}
