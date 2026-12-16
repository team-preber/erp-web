import { Plus } from 'lucide-react'
import { TemporaryPasswordModal } from '@/features/users/view/components/TemporaryPasswordModal/TemporaryPasswordModal'
import { UserFilterBar } from '@/features/users/view/components/UserFilterBar/UserFilterBar'
import { UserTable } from '@/features/users/view/components/UserTable/UserTable'
import { useUserListViewModel } from '@/features/users/viewmodel/useUserListViewModel'
import { Button, ConfirmDialog, ErrorState, Pagination, Select } from '@/shared/ui'
import styles from './UserListPage.module.css'
import { UserCreateModal } from '@/features/users/view/components/UserCreateModal/UserCreateModal'

export function UserListPage() {
  const vm = useUserListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>사용자 목록</h1>
          <span className={styles.screenId}>US-01</span>
        </div>
        <Button type="button" onClick={vm.openCreate}>
          <Plus className={styles.buttonIcon} aria-hidden />
          사용자 추가
        </Button>
      </div>

      <UserFilterBar
        keyword={vm.keywordDraft}
        role={vm.role}
        roleOptions={vm.roleOptions}
        tenancy={vm.tenancy}
        tenancyOptions={vm.tenancyOptions}
        status={vm.status}
        statusOptions={vm.statusOptions}
        isSearching={vm.isSearching}
        onKeywordChange={vm.changeKeywordDraft}
        onSearch={vm.search}
        onRoleChange={vm.changeRole}
        onTenancyChange={vm.changeTenancy}
        onStatusChange={vm.changeStatus}
        onReset={vm.reset}
      />

      <section className={styles.listCard} aria-label="사용자 목록">
        <div className={styles.listHeader}>
          검색 결과 <strong className={styles.count}>{vm.totalElements}</strong>명
        </div>

        {vm.isError && <ErrorState message={vm.errorMessage} onRetry={vm.retry} />}
        {vm.isEmpty && (
          <div className={styles.empty}>
            <p>검색 조건에 맞는 사용자가 없습니다.</p>
            <Button type="button" variant="secondary" onClick={vm.reset}>
              필터 초기화
            </Button>
          </div>
        )}
        {!vm.isError && !vm.isEmpty && (
          <UserTable
            rows={vm.rows}
            isLoading={vm.isLoading}
            onOpenDetail={vm.openDetail}
            onRequestPasswordReset={vm.openPasswordReset}
            onRequestStatusChange={vm.openStatusChange}
          />
        )}

        <div className={styles.listFooter}>
          <span>
            총 <strong className={styles.count}>{vm.totalElements}</strong>명
          </span>
          <span className={styles.pageSizeLabel}>페이지당</span>
          <Select
            aria-label="페이지당 사용자 수"
            className={styles.pageSize}
            options={vm.pageSizeOptions}
            value={vm.pageSize}
            onValueChange={vm.changePageSize}
          />
          {vm.totalElements > 0 && (
            <Pagination
              page={vm.currentPage}
              totalPages={vm.totalPages}
              onPageChange={vm.goToPage}
            />
          )}
        </div>
      </section>

      {vm.isCreateOpen && <UserCreateModal onClose={vm.closeCreate} />}

      <ConfirmDialog
        isOpen={vm.statusTarget !== null}
        title={vm.isDeactivateTarget ? '사용자를 비활성화할까요?' : '사용자를 다시 활성화할까요?'}
        description={
          <>
            <p className={styles.dialogTarget}>
              <span className={styles.dialogCode}>{vm.statusTarget?.employeeNo}</span> ·{' '}
              {vm.statusTarget?.name}
            </p>
            <p className={styles.dialogHint}>
              {vm.isDeactivateTarget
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
        confirmLabel={vm.isDeactivateTarget ? '비활성화' : '활성화'}
        tone={vm.isDeactivateTarget ? 'danger' : 'primary'}
        isPending={vm.isChangingStatus}
        onConfirm={vm.confirmStatusChange}
        onClose={vm.closeStatusChange}
      />

      <ConfirmDialog
        isOpen={vm.resetTarget !== null}
        title="비밀번호를 초기화할까요?"
        description={
          <>
            <p className={styles.dialogTarget}>
              <span className={styles.dialogCode}>{vm.resetTarget?.employeeNo}</span> ·{' '}
              {vm.resetTarget?.name}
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
