import { Check } from 'lucide-react'
import { Navigate } from 'react-router'
import { AuthCard } from '@/features/auth/view/components/AuthCard/AuthCard'
import { PasswordRuleList } from '@/features/auth/view/components/PasswordRuleList/PasswordRuleList'
import { useChangePasswordViewModel } from '@/features/auth/viewmodel/useChangePasswordViewModel'
import { Button, TextField } from '@/shared/ui'
import styles from './ChangePasswordPage.module.css'

export function ChangePasswordPage() {
  const vm = useChangePasswordViewModel()

  if (vm.shouldRedirectHome) return <Navigate to="/" replace />

  return (
    <AuthCard>
      <div className={styles.header}>
        <h1 className={styles.title}>비밀번호 변경</h1>
        <p className={styles.description}>
          첫 로그인에는 비밀번호를 반드시 변경해야 합니다.
          <br />
          발급 받으신 초기 비밀번호를 사용할 비밀번호로 바꿔 주세요.
        </p>
      </div>

      {vm.isDone ? (
        <div className={styles.done} role="status">
          <span className={styles.doneIcon} aria-hidden>
            <Check />
          </span>
          <div className={styles.doneText}>
            <strong className={styles.doneTitle}>비밀번호가 변경되었습니다</strong>
            <span className={styles.description}>
              계정이 활성화되었습니다. 이제 모든 메뉴를 사용할 수 있습니다.
            </span>
          </div>
          <Button type="button" isFullWidth className={styles.submit} onClick={vm.goHome}>
            {vm.homeLabel}
          </Button>
        </div>
      ) : (
        <form className={styles.form} onSubmit={vm.submit} noValidate>
          <TextField
            label="현재 비밀번호"
            type="password"
            placeholder="초기 비밀번호를 입력하세요"
            autoComplete="current-password"
            maxLength={vm.passwordMaxLength}
            autoFocus
            className={styles.authInput}
            shouldReserveMessage
            error={vm.errors.currentPassword?.message}
            {...vm.register('currentPassword')}
          />
          <TextField
            label="새 비밀번호"
            type="password"
            placeholder="새 비밀번호를 입력하세요"
            autoComplete="new-password"
            maxLength={vm.passwordMaxLength}
            className={styles.authInput}
            shouldReserveMessage
            hint="아래 규칙을 모두 충족해야 합니다"
            error={vm.errors.newPassword?.message}
            {...vm.register('newPassword')}
          />
          <TextField
            label="새 비밀번호 확인"
            type="password"
            placeholder="새 비밀번호를 한 번 더 입력하세요"
            autoComplete="new-password"
            maxLength={vm.passwordMaxLength}
            className={styles.authInput}
            shouldReserveMessage
            hint={vm.confirmHint}
            hintTone="success"
            error={vm.confirmError}
            {...vm.register('newPasswordConfirm')}
          />

          <PasswordRuleList rules={vm.passwordRules} />

          {/* 서버 오류 한 줄 자리를 항상 잡아 둔다. 오류가 나도 버튼이 밀리지 않는다 */}
          <p className={styles.formError} role="alert">
            {vm.errorMessage}
          </p>

          <Button
            type="submit"
            isFullWidth
            disabled={!vm.canSubmit}
            isLoading={vm.isSubmitting}
            className={styles.submit}
          >
            비밀번호 변경
          </Button>
        </form>
      )}

      <div className={styles.footer}>
        <button type="button" className={styles.logout} onClick={vm.logout}>
          로그아웃
        </button>
      </div>
    </AuthCard>
  )
}
