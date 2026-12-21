import { useId } from 'react'
import clsx from 'clsx'
import { Ban, ChevronLeft, LockKeyhole, Pencil } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { TemporaryPasswordModal } from '@/features/users/view/components/TemporaryPasswordModal/TemporaryPasswordModal'
import { UserProfileCard } from '@/features/users/view/components/UserProfileCard/UserProfileCard'
import { useUserDetailViewModel } from '@/features/users/viewmodel/useUserDetailViewModel'
import {
  Button,
  ConfirmDialog,
  ErrorState,
  FormField,
  InputBox,
  SearchSelect,
  Select,
  LoginHistoryTable,
} from '@/shared/ui'
import styles from './UserDetailPage.module.css'

// 같은 라우트에서 다른 사용자로 바뀌면 편집값 · 확인창 · 발급 결과가 이전 사용자 것으로 남지 않게 새로 그린다
export function UserDetailPage() {
  const { userId } = useParams()
  return <UserDetailContent key={userId} />
}

function UserDetailContent() {
  const vm = useUserDetailViewModel()
  const formId = useId()

  const actions = vm.isEditing ? (
    <>
      <Button
        type="button"
        variant="secondary"
        size="lg"
        disabled={vm.isSaving}
        onClick={vm.cancelEdit}
      >
        취소
      </Button>
      <Button type="submit" form={formId} size="lg" isLoading={vm.isSaving}>
        저장
      </Button>
    </>
  ) : (
    <>
      <Button
        type="button"
        variant="secondary"
        size="lg"
        disabled={vm.isLoading || vm.isResetDisabled}
        title={vm.resetTitle}
        onClick={vm.openReset}
      >
        <LockKeyhole className={styles.buttonIcon} aria-hidden />
        비밀번호 초기화
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="lg"
        className={clsx(vm.isDeactivateAction && styles.dangerButton)}
        disabled={vm.isLoading || vm.isStatusActionDisabled}
        title={vm.statusActionTitle}
        onClick={vm.openStatusChange}
      >
        <Ban className={styles.buttonIcon} aria-hidden />
        {vm.statusActionLabel}
      </Button>
      <Button type="button" size="lg" disabled={vm.isLoading} onClick={vm.startEdit}>
        <Pencil className={styles.buttonIcon} aria-hidden />
        수정
      </Button>
    </>
  )

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headingGroup}>
          <Link to={vm.listPath} className={styles.backLink}>
            <ChevronLeft className={styles.backIcon} aria-hidden />
            사용자 목록
          </Link>
          <div className={styles.titleGroup}>
            <h1 className={styles.title}>{vm.title}</h1>
            <span className={styles.screenId}>US-03</span>
          </div>
        </div>
        {!vm.isError && <div className={styles.actions}>{actions}</div>}
      </div>

      {vm.isError ? (
        <ErrorState message={vm.errorMessage} onRetry={vm.retry} />
      ) : (
        <div className={styles.columns} aria-busy={vm.isLoading}>
          <div className={styles.side}>
            <UserProfileCard
              name={vm.name}
              statusLabel={vm.statusLabel}
              statusTone={vm.statusTone}
              meta={vm.profileMeta}
            />
          </div>

          <div className={styles.main}>
            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>기본 정보</h2>
                {vm.isEditing && (
                  <p className={styles.cardNote}>
                    사번과 가입일은 수정할 수 없고, 상태는 상단 비활성화 버튼으로 바꿉니다.
                  </p>
                )}
              </div>

              {vm.isEditing ? (
                <form id={formId} className={styles.grid} onSubmit={vm.save} noValidate>
                  <div className={styles.readOnlyField}>
                    <span className={styles.readOnlyLabel}>사번</span>
                    <p className={clsx(styles.readOnlyValue, styles.mono)}>{vm.employeeNo}</p>
                  </div>

                  <FormField
                    label="이름"
                    htmlFor="us-03-name"
                    isRequired
                    error={vm.errors.name?.message}
                  >
                    <InputBox
                      id="us-03-name"
                      maxLength={vm.nameMaxLength}
                      autoComplete="off"
                      isInvalid={Boolean(vm.errors.name)}
                      disabled={vm.isSaving}
                      aria-describedby="us-03-name-message"
                      {...vm.register('name')}
                    />
                  </FormField>

                  <FormField
                    label="소속"
                    htmlFor="us-03-tenancy"
                    isRequired
                    error={vm.errors.tenancyId?.message || vm.tenancyLoadError}
                  >
                    <SearchSelect
                      id="us-03-tenancy"
                      className={styles.tenancySelect}
                      options={vm.tenancyOptions}
                      value={vm.tenancyId}
                      onValueChange={vm.changeTenancy}
                      searchPlaceholder="소속명 검색"
                      emptyText="일치하는 소속이 없습니다"
                      isLoading={vm.isTenancyLoading}
                      isInvalid={Boolean(vm.errors.tenancyId)}
                      disabled={vm.isSaving}
                    />
                  </FormField>

                  <FormField
                    label="권한"
                    htmlFor="us-03-role"
                    isRequired
                    error={vm.errors.role?.message}
                  >
                    <Select
                      id="us-03-role"
                      size="lg"
                      options={vm.roleOptions}
                      value={vm.role}
                      isInvalid={Boolean(vm.errors.role)}
                      disabled={vm.isSaving}
                      onValueChange={vm.changeRole}
                    />
                  </FormField>

                  <FormField label="직급" htmlFor="us-03-position">
                    <Select
                      id="us-03-position"
                      size="lg"
                      options={vm.positionOptions}
                      value={vm.position}
                      disabled={vm.isSaving}
                      onValueChange={vm.changePosition}
                    />
                  </FormField>

                  <div className={styles.readOnlyField}>
                    <span className={styles.readOnlyLabel}>상태</span>
                    <p className={styles.readOnlyValue}>{vm.statusLabel}</p>
                  </div>

                  <div className={styles.readOnlyField}>
                    <span className={styles.readOnlyLabel}>가입일</span>
                    <p className={styles.readOnlyValue}>{vm.joinedAt}</p>
                  </div>

                  {/* 서버 오류 한 줄 자리를 항상 잡아 둔다 */}
                  <p className={clsx(styles.formError, styles.span2)} role="alert">
                    {vm.formErrorMessage}
                  </p>
                </form>
              ) : (
                <dl className={styles.grid}>
                  {vm.infoItems.map((item) => (
                    <div key={item.label} className={styles.infoItem}>
                      <dt className={styles.infoLabel}>{item.label}</dt>
                      <dd className={clsx(styles.infoValue, item.isMonospace && styles.mono)}>
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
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

      <ConfirmDialog
        isOpen={vm.isDiscardConfirmOpen}
        title="수정을 취소할까요?"
        description="입력한 내용은 저장되지 않습니다."
        confirmLabel="수정 취소"
        cancelLabel="계속 수정"
        tone="danger"
        onConfirm={vm.discard}
        onClose={vm.keepEditing}
      />

      <ConfirmDialog
        isOpen={vm.isStatusConfirmOpen}
        title={vm.isDeactivateConfirm ? '사용자를 비활성화할까요?' : '사용자를 다시 활성화할까요?'}
        description={
          <>
            <p className={styles.dialogTarget}>
              <span className={styles.dialogCode}>{vm.employeeNo}</span> · {vm.name}
            </p>
            <p className={styles.dialogHint}>
              {vm.isDeactivateConfirm
                ? '비활성 사용자는 로그인할 수 없습니다. 등록 · 처리 이력은 그대로 남습니다.'
                : '다시 로그인할 수 있게 됩니다.'}
            </p>
            {vm.statusError && (
              <p className={styles.dialogError} role="alert">
                {vm.statusError}
              </p>
            )}
          </>
        }
        confirmLabel={vm.statusConfirmLabel}
        tone={vm.isDeactivateConfirm ? 'danger' : 'primary'}
        isPending={vm.isChangingStatus}
        onConfirm={vm.confirmStatusChange}
        onClose={vm.closeStatusChange}
      />

      <ConfirmDialog
        isOpen={vm.isResetConfirmOpen}
        title="비밀번호를 초기화할까요?"
        description={
          <>
            <p className={styles.dialogTarget}>
              <span className={styles.dialogCode}>{vm.employeeNo}</span> · {vm.name}
            </p>
            <p className={styles.dialogHint}>
              임시 비밀번호가 새로 발급되고, 사용자는 다음 로그인 때 비밀번호를 바꿔야 합니다.
            </p>
          </>
        }
        confirmLabel="초기화"
        tone="danger"
        isPending={vm.isResetting}
        onConfirm={vm.confirmReset}
        onClose={vm.closeReset}
      />

      {vm.issuedPassword && (
        <TemporaryPasswordModal
          name={vm.issuedPassword.name}
          employeeNo={vm.issuedPassword.employeeNo}
          temporaryPassword={vm.issuedPassword.temporaryPassword}
          onClose={vm.closeIssuedPassword}
        />
      )}
    </div>
  )
}
