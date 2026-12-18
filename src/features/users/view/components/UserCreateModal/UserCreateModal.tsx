import styles from './UserCreateModal.module.css'
import { useUserCreateModalViewModel } from '@/features/users/viewmodel/useUserCreateModalViewModel.ts'
import { useId } from 'react'
import { Check, Info } from 'lucide-react'
import {
  Button,
  ConfirmDialog,
  FormField,
  InputBox,
  Modal,
  SearchSelect,
  Select,
} from '@/shared/ui'
import clsx from 'clsx'
import { TemporaryPasswordBox } from '@/features/users/view/components/TemporaryPasswordBox/TemporaryPasswordBox.tsx'

type UserCreateModalProps = {
  onClose: () => void
}

// US-02 사용자 추가. 열려 있을 때만 그려서, 닫으면 입력값과 임시 비밀번호가 함께 사라진다
export function UserCreateModal({ onClose }: UserCreateModalProps) {
  const vm = useUserCreateModalViewModel({ onClose })
  const formId = useId()

  const footer = vm.isDone ? (
    <Button type={'button'} size={'lg'} onClick={onClose}>
      확인
    </Button>
  ) : (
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
      <Button type="submit" form={formId} size="lg" isLoading={vm.isSubmitting}>
        등록
      </Button>
    </>
  )

  return (
    <Modal
      isOpen
      size={'sm'}
      title={vm.title}
      titleAside={<span className={styles.screenId}>US-02</span>}
      onRequestClose={vm.requestClose}
      isCloseDisabled={vm.isSubmitting}
      footer={footer}
    >
      {vm.isDone ? (
        <div>
          {/* 완료 화면 */}
          <div className={styles.done}>
            <span className={styles.doneIcon}>
              <Check aria-hidden />
            </span>
            <p className={styles.doneTitle}>사용자가 등록되었습니다</p>
            <dl className={styles.info}>
              {vm.createdInfo.map((item) => (
                <div key={item.label} className={styles.infoItem}>
                  <dt className={styles.infoLabel}>{item.label}</dt>
                  <dd className={clsx(styles.infoValue, item.tone && styles[item.tone])}>
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
            <TemporaryPasswordBox temporaryPassword={vm.temporaryPassword} />
          </div>
        </div>
      ) : (
        <form id={formId} className={styles.form} onSubmit={vm.submit} noValidate>
          {/* 입력 칸 */}
          {/* 사번 */}
          <FormField
            label={'사번'}
            htmlFor="us-02-employee-no"
            isRequired
            error={vm.errors.employeeNo?.message}
          >
            <InputBox
              id={'us-02-employee-no'}
              isMonospace
              maxLength={vm.employeeNoMaxLength}
              placeholder={'예: HQ001, BR001'}
              autoComplete="off"
              isInvalid={Boolean(vm.errors.employeeNo)}
              aria-describedby={'us-02-employee-no-message'}
              {...vm.register('employeeNo')}
            />
          </FormField>
          {/* 아름 */}
          <FormField label={'이름'} htmlFor="us-02-name" isRequired error={vm.errors.name?.message}>
            <InputBox
              id={'us-02-name'}
              maxLength={vm.nameMaxLength}
              placeholder={'이름 입력'}
              autoComplete="off"
              isInvalid={Boolean(vm.errors.name)}
              aria-describedby={'us-02-name-message'}
              {...vm.register('name')}
            ></InputBox>
          </FormField>
          {/* 소속 */}
          <FormField label={'소속'} htmlFor="us-02-tenancy" isRequired error={vm.tenancyTypeError}>
            <Select
              id={'us-02-tenancy'}
              size={'lg'}
              options={vm.tenancyTypeOptions}
              value={vm.tenancyType}
              isInvalid={Boolean(vm.tenancyTypeError)}
              onValueChange={vm.changeTenancyType}
              aria-describedby={'us-02-tenancy-message'}
            ></Select>
          </FormField>

          {/* 소속 지점: 소속이 지점일 때만 */}
          {vm.isBranchSelectVisible && (
            <FormField label={'소속 지점'} htmlFor="us-02-branch" isRequired error={vm.branchError}>
              <SearchSelect
                id={'us-02-branch'}
                className={styles.branchSelect}
                options={vm.branchOptions}
                value={vm.branchId}
                onValueChange={vm.changeBranch}
                searchPlaceholder="지점명 검색"
                emptyText="일치하는 지점이 없습니다"
                isLoading={vm.isBranchLoading}
                isError={vm.isBranchLoadError}
                isInvalid={Boolean(vm.branchError)}
              />
            </FormField>
          )}

          {/* 권한 */}
          <FormField label={'권한'} htmlFor="us-02-role" isRequired error={vm.errors.role?.message}>
            <Select
              id={'us-02-role'}
              size={'lg'}
              options={vm.roleOptions}
              value={vm.role}
              isInvalid={Boolean(vm.errors.role)}
              onValueChange={vm.changeRole}
              aria-describedby={'us-02-role-message'}
              disabled={vm.isRoleDisabled}
            ></Select>
          </FormField>

          {/* 직급 */}
          <FormField
            label={'직급'}
            htmlFor="us-02-position"
            //isRequired
          >
            <Select
              id={'us-02-position'}
              size={'lg'}
              options={vm.positionOptions}
              value={vm.position}
              onValueChange={vm.changePosition}
            ></Select>
          </FormField>
        </form>
      )}

      {/* 안내 박스 */}
      <div className={clsx(styles.notice, styles.span2)}>
        <Info className={styles.noticeIcon} aria-hidden />
        <p>
          임시 비밀번호는 등록 완료 후 한 번만 표시됩니다.
          <br />
          사용자는 첫 로그인 시 비밀번호를 변경해야 합니다. (등록 시 상태: 대기)
        </p>
      </div>

      {/* 서버 오류 한 줄 자리를 항상 잡아 둔다 */}
      <p className={clsx(styles.formError, styles.span2)} role="alert">
        {vm.errorMessage}
      </p>

      {/* 작성 취소 확인창 */}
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
