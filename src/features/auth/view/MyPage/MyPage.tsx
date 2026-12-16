import { UserRound } from 'lucide-react'
import clsx from 'clsx'
import { ChangePasswordModal } from '@/features/auth/view/components/ChangePasswordModal/ChangePasswordModal'
import { useMyPageViewModel } from '@/features/auth/viewmodel/useMyPageViewModel'
import { Button, ErrorState, LoginHistoryTable } from '@/shared/ui'
import styles from './MyPage.module.css'

export function MyPage() {
  const vm = useMyPageViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>마이페이지</h1>
        <span className={styles.screenId}>MY-01</span>
      </div>

      {vm.isError ? (
        <ErrorState message="내 정보를 불러오지 못했습니다" onRetry={vm.retry} />
      ) : (
        <div className={styles.columns}>
          <div className={styles.side}>
            <section className={clsx(styles.card, styles.profile)}>
              <span className={styles.avatar} aria-hidden>
                <UserRound />
              </span>
              <p className={styles.name}>{vm.name}</p>
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>비밀번호 변경</h2>
              <p className={styles.description}>
                마지막 변경일: {vm.passwordChangedLabel}
                <br />
                주기적으로 비밀번호를 변경해 주세요.
              </p>
              <Button
                type="button"
                size="lg"
                isFullWidth
                aria-haspopup="dialog"
                onClick={vm.openPasswordModal}
              >
                비밀번호 변경하기
              </Button>
            </section>
          </div>

          <div className={styles.main}>
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>기본 정보</h2>
              <dl className={styles.infoGrid}>
                {vm.infoFields.map((field) => (
                  <div key={field.label} className={styles.infoRow}>
                    <dt className={styles.infoLabel}>{field.label}</dt>
                    <dd className={styles.infoValue}>{field.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className={styles.card}>
              <h2 className={styles.cardTitle}>최근 로그인 기록</h2>
              <LoginHistoryTable
                rows={vm.loginHistoryRows}
                isLoading={vm.isLoginHistoryLoading}
                isError={vm.isLoginHistoryError}
                onRetry={vm.retryLoginHistory}
              />
            </section>
          </div>
        </div>
      )}

      {vm.isPasswordModalOpen && <ChangePasswordModal onClose={vm.closePasswordModal} />}
    </div>
  )
}
