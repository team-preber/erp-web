import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import {
  HQ_TENANCY,
  USER_EMPLOYEE_NO_MAX_LENGTH,
  USER_NAME_MAX_LENGTH,
  USER_POSITION_OPTIONS,
  USER_ROLE_OPTIONS,
  USER_STATUS_LABEL,
} from '@/features/users/model/user.constants'
import type { CreatedUser } from '@/features/users/model/user.types'
import {
  isRoleAllowed,
  toCreateUserRequest,
  USER_FORM_DEFAULT_VALUES,
  userFormSchema,
  type UserFormValues,
} from '@/features/users/model/userForm.schema'
import { useBranches, useCreateUser } from '@/features/users/model/userQueries'
import { isApiError } from '@/shared/api/apiError'
import { ROLE_LABEL, type Role } from '@/shared/auth/permissions'
import type { SelectOption } from '@/shared/ui'

const EMPTY_VALUE = '—'

const POSITION_OPTIONS = [{ value: '', label: '직급 선택' }, ...USER_POSITION_OPTIONS]

export type CreatedUserInfoItem = {
  label: string
  value: string
  tone?: 'mono' | 'warning'
}

function toInfoItems({ user }: CreatedUser): CreatedUserInfoItem[] {
  return [
    { label: '사번', value: user.employeeNo, tone: 'mono' },
    { label: '이름', value: user.name },
    { label: '소속', value: user.tenancy.name },
    { label: '권한', value: ROLE_LABEL[user.role] },
    { label: '직급', value: user.position || EMPTY_VALUE },
    {
      label: '상태',
      value: `${USER_STATUS_LABEL[user.status]} (첫 로그인 시 비밀번호 변경)`,
      tone: 'warning',
    },
  ]
}

function isFormField(field: string): field is keyof UserFormValues {
  return field in USER_FORM_DEFAULT_VALUES
}

/** 칸에 붙일 수 있는 오류(사번 중복 등)는 칸에, 나머지만 폼 아래 한 줄에 */
function toFormErrorMessage(error: Error | null): string {
  if (!error) return ''
  if (isApiError(error)) return error.fieldErrors.length > 0 ? '' : error.message
  return '사용자를 등록하지 못했습니다. 잠시 후 다시 시도하세요'
}

type UseUserCreateModalViewModelOptions = {
  onClose: () => void
}

export function useUserCreateModalViewModel({ onClose }: UseUserCreateModalViewModelOptions) {
  // 1. 훅
  const [created, setCreated] = useState<CreatedUser | null>(null)
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false)
  const branches = useBranches()
  const createUser = useCreateUser()

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isDirty, isSubmitted },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: USER_FORM_DEFAULT_VALUES,
  })

  const [tenancyId, role, position] = useWatch({
    control,
    name: ['tenancyId', 'role', 'position'],
  })

  // 2. 계산값
  const tenancyOptions = [
    { value: '', label: '소속 선택' },
    { value: HQ_TENANCY.id, label: HQ_TENANCY.name },
    ...(branches.data ?? []).map((branch) => ({ value: branch.id, label: branch.name })),
  ]

  // 소속에 맞는 권한만 보여 준다 (본사 → 관리자 · 본사 권한, 지점 → 지점 권한)
  const roleOptions: SelectOption<Role | ''>[] = [
    { value: '', label: tenancyId ? '권한 선택' : '소속을 먼저 선택하세요' },
    ...USER_ROLE_OPTIONS.filter((option) => isRoleAllowed(option.value, tenancyId)),
  ]

  // Select는 register를 못 써서 setValue로 넣는다. 한 번 제출한 뒤부터는 바꿀 때마다 다시 검증
  const setOptions = { shouldDirty: true, shouldValidate: isSubmitted }

  // 3. 동작
  const changeTenancy = (next: string) => {
    setValue('tenancyId', next, setOptions)
    // 본사 ↔ 지점으로 바뀌어 지금 권한이 맞지 않으면 비운다
    if (role !== '' && !isRoleAllowed(role, next)) setValue('role', '', setOptions)
  }

  const submit = (values: UserFormValues) => {
    const request = toCreateUserRequest(values)
    if (!request) return
    createUser.mutate(request, {
      onSuccess: setCreated,
      onError: (error) => {
        if (!isApiError(error)) return
        for (const { field, message } of error.fieldErrors) {
          if (isFormField(field))
            setError(
              field,
              { message: message },
              {
                shouldFocus: true,
              },
            )
        }
      },
    })
  }

  // x ESC 바깥 클릭 취소 모두 여기로 옴 작성 중이면 먼저 확인
  const requestClose = () => {
    if (createUser.isPending) return
    if (!created && isDirty) {
      setIsDiscardConfirmOpen(true)
      return
    }
    onClose()
  }

  return {
    isDone: created !== null,
    title: created ? '등록 완료' : '사용자 추가',

    // 폼
    register,
    errors,
    employeeNoMaxLength: USER_EMPLOYEE_NO_MAX_LENGTH,
    nameMaxLength: USER_NAME_MAX_LENGTH,
    tenancyId,
    tenancyOptions,
    tenancyLoadError: branches.isError ? '지점 목록을 불러오지 못했습니다' : '',
    changeTenancy,
    role,
    roleOptions,
    isRoleDisabled: tenancyId === '',
    changeRole: (next: Role | '') => setValue('role', next, setOptions),
    position,
    positionOptions: POSITION_OPTIONS,
    changePosition: (next: string) => setValue('position', next, setOptions),
    errorMessage: toFormErrorMessage(createUser.error),
    isSubmitting: createUser.isPending,
    submit: handleSubmit(submit),

    // 등록 완료
    createdInfo: created ? toInfoItems(created) : [],
    temporaryPassword: created?.temporaryPassword ?? '',

    // 닫기
    requestClose,
    isDiscardConfirmOpen,
    keepEditing: () => setIsDiscardConfirmOpen(false),
    discard: onClose,
  }
}
