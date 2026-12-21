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
  toUserFormErrors,
  USER_FORM_DEFAULT_VALUES,
  userFormSchema,
  type UserFormValues,
} from '@/features/users/model/userForm.schema'
import { useCreateUser } from '@/features/users/model/userQueries'
import { useBranchWarehouses } from '@/features/warehouses'
import { isApiError } from '@/shared/api/apiError'
import { ROLE_LABEL, type Role } from '@/shared/auth/permissions'
import { TENANCY_TYPE, type TenancyType } from '@/shared/auth/types'
import type { SearchSelectOption, SelectOption } from '@/shared/ui'

const EMPTY_VALUE = '—'

const POSITION_OPTIONS = [{ value: '', label: '직급 선택' }, ...USER_POSITION_OPTIONS]

// 소속은 본사 / 지점 중 먼저 고르고, 지점이면 소속 지점을 한 번 더 고른다
const TENANCY_TYPE_OPTIONS: SelectOption<TenancyType | ''>[] = [
  { value: '', label: '소속 선택' },
  { value: TENANCY_TYPE.HQ, label: HQ_TENANCY.name },
  { value: TENANCY_TYPE.BRANCH, label: '지점' },
]

// 지점을 아직 고르지 않았어도 지점 권한을 보여 주기 위한 값 (isRoleAllowed는 본사 id가 아니면 지점으로 본다)
const BRANCH_ROLE_SCOPE = TENANCY_TYPE.BRANCH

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

/** 칸에 붙일 수 있는 오류(사번 중복 등)는 칸에, 나머지만 폼 아래 한 줄에 */
function toFormErrorMessage(error: Error | null): string {
  if (!error) return ''
  if (isApiError(error)) return toUserFormErrors(error).length > 0 ? '' : error.message
  return '사용자를 등록하지 못했습니다. 잠시 후 다시 시도하세요'
}

type UseUserCreateModalViewModelOptions = {
  onClose: () => void
}

export function useUserCreateModalViewModel({ onClose }: UseUserCreateModalViewModelOptions) {
  // 1. 훅
  const [created, setCreated] = useState<CreatedUser | null>(null)
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false)
  const [tenancyType, setTenancyType] = useState<TenancyType | ''>('')
  const branches = useBranchWarehouses()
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
  const isBranch = tenancyType === TENANCY_TYPE.BRANCH
  const branchOptions: SearchSelectOption[] = [
    { value: '', label: '지점 선택' },
    ...(branches.data ?? []).map((branch) => ({ value: String(branch.id), label: branch.name })),
  ]
  // 권한 선택지를 정하는 소속. 지점은 어느 지점이든 같은 권한이라 지점을 고르기 전에도 지점 권한을 보여 준다
  const roleScope =
    tenancyType === TENANCY_TYPE.HQ ? HQ_TENANCY.id : isBranch ? BRANCH_ROLE_SCOPE : ''
  // 지점을 고르지 않고 등록하면 '소속을 선택하세요' 대신 지점 칸에 안내한다
  const tenancyError = errors.tenancyId?.message ?? ''
  const branchError =
    isBranch && errors.tenancyId ? (tenancyId ? tenancyError : '지점을 선택하세요') : ''

  // 소속에 맞는 권한만 보여 준다 (본사 → 관리자 · 본사 권한, 지점 → 지점 권한)
  const roleOptions: SelectOption<Role | ''>[] = [
    { value: '', label: roleScope ? '권한 선택' : '소속을 먼저 선택하세요' },
    ...USER_ROLE_OPTIONS.filter((option) => isRoleAllowed(option.value, roleScope)),
  ]

  // Select는 register를 못 써서 setValue로 넣는다. 한 번 제출한 뒤부터는 바꿀 때마다 다시 검증
  const setOptions = { shouldDirty: true, shouldValidate: isSubmitted }

  // 3. 동작
  // 본사면 소속이 바로 정해지고, 지점이면 소속 지점을 고를 때까지 비워 둔다
  const changeTenancyType = (next: TenancyType | '') => {
    setTenancyType(next)
    setValue('tenancyId', next === TENANCY_TYPE.HQ ? HQ_TENANCY.id : '', setOptions)
    // 본사 ↔ 지점으로 바뀌어 지금 권한이 맞지 않으면 비운다
    const nextScope =
      next === TENANCY_TYPE.HQ
        ? HQ_TENANCY.id
        : next === TENANCY_TYPE.BRANCH
          ? BRANCH_ROLE_SCOPE
          : ''
    if (role !== '' && !isRoleAllowed(role, nextScope)) setValue('role', '', setOptions)
  }

  const submit = (values: UserFormValues) => {
    const request = toCreateUserRequest(values)
    if (!request) return
    createUser.mutate(request, {
      onSuccess: setCreated,
      onError: (error) => {
        if (!isApiError(error)) return
        for (const { field, message } of toUserFormErrors(error)) {
          setError(field, { message }, { shouldFocus: true })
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
    tenancyType,
    tenancyTypeOptions: TENANCY_TYPE_OPTIONS,
    tenancyTypeError: isBranch ? '' : tenancyError,
    changeTenancyType,
    isBranchSelectVisible: isBranch,
    branchId: isBranch ? tenancyId : '',
    branchOptions,
    branchError: branchError || (branches.isError ? '지점 목록을 불러오지 못했습니다' : ''),
    isBranchLoading: branches.isLoading,
    isBranchLoadError: branches.isError,
    changeBranch: (next: string) => setValue('tenancyId', next, setOptions),
    role,
    roleOptions,
    isRoleDisabled: roleScope === '',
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
