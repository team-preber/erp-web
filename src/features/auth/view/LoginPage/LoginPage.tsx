import { Controller } from 'react-hook-form'
import { AuthCard } from '@/features/auth/view/components/AuthCard/AuthCard'
import { useLoginViewModel } from '@/features/auth/viewmodel/useLoginViewModel'
import { Button, SegmentedControl, TextField } from '@/shared/ui'
import styles from './LoginPage.module.css'

export function LoginPage() {
  const vm = useLoginViewModel()

  return (
    <AuthCard>
      <div className={styles.brand}>
        <img
          src={`${import.meta.env.BASE_URL}hyundai_partsever_logo.svg`}
          alt="HYUNDAI PartsEver"
          width={2170}
          height={725}
          className={styles.logo}
        />
        <p className={styles.subtitle}>부품관리 시스템</p>
      </div>

      <form className={styles.form} onSubmit={vm.submit} noValidate>
        <div className={styles.affiliation}>
          <span className={styles.label} aria-hidden>
            소속 선택
          </span>
          <Controller
            control={vm.control}
            name="affiliation"
            render={({ field }) => (
              <SegmentedControl
                aria-label="소속 선택"
                options={vm.affiliationOptions}
                value={field.value}
                onValueChange={field.onChange}
                disabled={vm.isSubmitting}
              />
            )}
          />
          <p className={styles.guide}>{vm.affiliationGuide}</p>
        </div>

        <TextField
          label="사번"
          placeholder="사번을 입력하세요"
          autoComplete="username"
          autoFocus
          className={styles.authInput}
          shouldReserveMessage
          error={vm.errors.employeeNo?.message}
          {...vm.register('employeeNo')}
        />
        <TextField
          label="비밀번호"
          type="password"
          placeholder="비밀번호를 입력하세요"
          autoComplete="current-password"
          className={styles.authInput}
          shouldReserveMessage
          error={vm.errors.password?.message}
          {...vm.register('password')}
        />

        {/* 서버 오류 한 줄 자리를 항상 잡아 둔다. 오류가 나도 버튼이 밀리지 않는다 */}
        <p className={styles.formError} role="alert">
          {vm.errorMessage}
        </p>

        <Button type="submit" isFullWidth isLoading={vm.isSubmitting} className={styles.submit}>
          로그인
        </Button>
      </form>
    </AuthCard>
  )
}
