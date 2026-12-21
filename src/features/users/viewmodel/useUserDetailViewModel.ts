import { ApiError, isApiError } from '@/shared/api/apiError.ts'
import {
  HQ_TENANCY,
  USER_ERROR_CODE,
  USER_NAME_MAX_LENGTH,
  USER_POSITION_OPTIONS,
  USER_ROLE_OPTIONS,
  USER_STATUS_LABEL,
  USER_STATUS_TONE,
} from '@/features/users/model/user.constants.ts'
import { useParams } from 'react-router'
import { useAuthStore } from '@/shared/auth/authStore.ts'
import { useState } from 'react'
import {
  useChangeUserStatus,
  useResetUserPassword,
  useUpdateUser,
  useUser,
  useUserLoginHistories,
} from '@/features/users/model/userQueries.ts'
import { useBranchWarehouses } from '@/features/warehouses'
import { useForm, useWatch } from 'react-hook-form'
import {
  isRoleAllowed,
  toUserFormErrors,
  toUpdateUserRequest,
  toUserFormValues,
  USER_FORM_DEFAULT_VALUES,
  userFormSchema,
  type UserFormValues,
} from '@/features/users/model/userForm.schema.ts'
import { zodResolver } from '@hookform/resolvers/zod'
import type { User, UserDetail, UserTenancy } from '@/features/users/model/user.types.ts'
import { formatDate, formatDateTime } from '@/shared/lib/format/date.ts'
import { ROUTES } from '@/shared/constants/routes.ts'
import { type Role, ROLE_LABEL } from '@/shared/auth/permissions.ts'
import { USER_STATUS } from '@/shared/auth/types.ts'
import { type SearchSelectOption, type SelectOption, toast } from '@/shared/ui'
import { toLoginHistoryRows } from '@/shared/auth/loginHistory.ts'

// 1 이상의 10진수만. Number()는 '0x1' · '1e2' · '1.0' · ' 1'도 정수로 바꿔 버리므로 형식부터 본다
const USER_ID_PATTERN = /^[1-9]\d*$/

function parseUserId(value: string | undefined): number {
  const userId = Number(value)
  // /users/abc 같은 잘못된 주소도 API 404와 같은 본문 404로 보낸다 (굳이 서버에 요청할 필요가 없음)
  if (!value || !USER_ID_PATTERN.test(value) || !Number.isSafeInteger(userId)) {
    throw new ApiError(404, USER_ERROR_CODE.NOT_FOUND, '사용자를 찾을 수 없습니다')
  }
  return userId
}

// 비활성화 · 활성화 확인창을 열 때 고정하는 의도
const STATUS_INTENT = {
  DEACTIVATE: 'DEACTIVATE',
  ACTIVATE: 'ACTIVATE',
} as const

type StatusIntent = (typeof STATUS_INTENT)[keyof typeof STATUS_INTENT]

// 비밀번호 초기화 결과. 요청할 때의 대상 계정과 발급된 비밀번호를 묶어 둔다
type IssuedPassword = {
  name: string
  employeeNo: string
  temporaryPassword: string
}

const EMPTY_VALUE = '—'

export type UserInfoItem = {
  label: string
  value: string
  isMonospace?: boolean // 사번만 고정폭 글꼴
}

function toInfoItems(user: User): UserInfoItem[] {
  return [
    { label: '사번', value: user.employeeNo, isMonospace: true },
    { label: '이름', value: user.name },
    { label: '소속', value: user.tenancy.name },
    { label: '권한', value: ROLE_LABEL[user.role] },
    { label: '직급', value: user.position || EMPTY_VALUE },
    { label: '상태', value: USER_STATUS_LABEL[user.status] },
    { label: '가입일', value: formatDate(user.createdAt) },
  ]
}

function toProfileMeta(user: UserDetail): UserInfoItem[] {
  return [
    { label: '마지막 로그인', value: formatDateTime(user.lastLoginAt) || EMPTY_VALUE },
    { label: '최종 수정일', value: formatDate(user.updatedAt) || EMPTY_VALUE },
    { label: '비밀번호 변경일', value: formatDate(user.passwordChangedAt) || EMPTY_VALUE },
  ]
}

function toPositionOptions(current: string): SelectOption<string>[] {
  const options = [{ value: '', label: '직급 선택' }, ...USER_POSITION_OPTIONS]
  if (!current || options.some((option) => option.value === current)) return options
  return [...options, { value: current, label: current }]
}

// 본사 + 활성 지점 + 지금 소속 지점. 소속 지점이 비활성화돼 목록에서 빠져도 이름이 보이게 한다
function toTenancyOptions(
  branches: readonly { id: number; name: string }[],
  current: UserTenancy | undefined,
): SearchSelectOption[] {
  const options = [
    { value: HQ_TENANCY.id, label: HQ_TENANCY.name },
    ...branches.map((branch) => ({ value: String(branch.id), label: branch.name })),
  ]
  if (!current || current.warehouseId === null) return options
  const value = String(current.warehouseId)
  if (options.some((option) => option.value === value)) return options
  return [...options, { value, label: current.name }]
}

/** 칸에 붙일 수 있는 오류는 칸에, 나머지만 폼 아래 한 줄에 */
function toFormErrorMessage(error: Error | null): string {
  if (!error) return ''
  if (isApiError(error)) return toUserFormErrors(error).length > 0 ? '' : error.message
  return '사용자 정보를 저장하지 못했습니다. 잠시 후 다시 시도하세요'
}

export function useUserDetailViewModel() {
  // 1. 훅
  const params = useParams()
  const userId = parseUserId(params.userId)
  const myId = useAuthStore((state) => state.user?.id)
  const [isEditing, setIsEditing] = useState(false)
  const detail = useUser(userId)
  const loginHistory = useUserLoginHistories(userId)
  const branches = useBranchWarehouses()
  const updateUser = useUpdateUser()
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false)
  const [statusIntent, setStatusIntent] = useState<StatusIntent | null>(null)
  const [statusError, setStatusError] = useState('')
  const changeStatus = useChangeUserStatus()
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false)
  const [issuedPassword, setIssuedPassword] = useState<IssuedPassword | null>(null)
  const resetPassword = useResetUserPassword()

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isDirty, dirtyFields, isSubmitted },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: USER_FORM_DEFAULT_VALUES,
  })
  const [tenancyId, role, position] = useWatch({
    control,
    name: ['tenancyId', 'role', 'position'],
  })

  // 2. 계산값
  const user = detail.data
  const isSelf = user !== undefined && user.id === myId
  const isInactive = user?.status === USER_STATUS.INACTIVE

  const tenancyOptions = toTenancyOptions(branches.data ?? [], user?.tenancy)
  const roleOptions: SelectOption<Role | ''>[] = [
    { value: '', label: '권한 선택' },
    ...USER_ROLE_OPTIONS.filter((option) => isRoleAllowed(option.value, tenancyId)),
  ]
  // Select는 register를 못 써서 setValue로 넣는다. 한 번 제출한 뒤부터는 바꿀 때마다 다시 검증
  const setOptions = { shouldDirty: true, shouldValidate: isSubmitted }

  // 3. 동작
  const startEdit = () => {
    if (!user) return
    reset(toUserFormValues(user)) // 이 값이 "처음 값"이 되어 isDirty의 기준이 된다
    updateUser.reset() // 지난번 저장 실패 메시지를 지운다
    setIsEditing(true)
  }

  const cancelEdit = () => {
    if (updateUser.isPending) return
    if (isDirty) {
      setIsDiscardConfirmOpen(true)
      return
    }
    setIsEditing(false)
  }

  const changeTenancy = (next: string) => {
    setValue('tenancyId', next, setOptions)
    // 본사 ↔ 지점으로 바뀌어 지금 권한이 맞지 않으면 비운다
    if (role !== '' && !isRoleAllowed(role, next)) setValue('role', '', setOptions)
  }

  const save = (values: UserFormValues) => {
    // 바뀐 게 없으면 요청 없이 보기 모드로
    if (!isDirty) {
      setIsEditing(false)
      return
    }
    const request = toUpdateUserRequest(values, dirtyFields)
    if (!request) return
    updateUser.mutate(
      { userId, request },
      {
        onSuccess: (updated) => {
          toast.success(`${updated.name} 사용자 정보를 저장했습니다`)
          setIsEditing(false)
        },
        onError: (error) => {
          if (!isApiError(error)) return
          for (const { field, message } of toUserFormErrors(error)) {
            setError(field, { message }, { shouldFocus: true })
          }
        },
      },
    )
  }

  // 요청은 확인창을 열 때 고정한 의도로 보낸다. 창이 열린 동안 상태가 다시 조회돼도 반대 동작이 나가지 않는다
  const confirmStatusChange = () => {
    if (!statusIntent || !user) return
    const isActivating = statusIntent === STATUS_INTENT.ACTIVATE
    // 응답은 { id, status }뿐이라 문구에 쓸 이름은 요청할 때 잡아 둔다
    const { name } = user
    changeStatus.mutate(
      { userId, isActive: isActivating },
      {
        onSuccess: () => {
          toast.success(
            isActivating
              ? `${name} 사용자를 다시 활성화했습니다`
              : `${name} 사용자를 비활성화했습니다`,
          )
          setStatusIntent(null)
        },
        // 409(본인 계정 · 이미 바뀐 상태 등)는 확인창 안에, 나머지는 공통 실패 토스트가 띄운다
        onError: (error) => {
          if (isApiError(error) && error.status === 409) {
            setStatusError(error.message)
            return
          }
          setStatusIntent(null)
        },
      },
    )
  }

  const confirmReset = () => {
    if (!user) return
    // 응답 전에 화면의 사용자 정보가 바뀌어도 결과에는 요청한 계정을 보여 준다
    const target = { name: user.name, employeeNo: user.employeeNo }
    resetPassword.mutate(userId, {
      onSuccess: (temporaryPassword) => {
        setIsResetConfirmOpen(false)
        setIssuedPassword({ ...target, temporaryPassword })
      },
      // 실패 사유는 공통 실패 토스트
      onError: () => setIsResetConfirmOpen(false),
    })
  }

  return {
    // 상단
    listPath: ROUTES.users,
    title: isEditing ? '사용자 정보 수정' : '사용자 상세',
    isEditing,

    // 조회
    retry: () => void detail.refetch(),
    isLoading: detail.isPending,
    isError: detail.isError,
    errorMessage: isApiError(detail.error)
      ? detail.error.message
      : '사용자 정보를 불러오지 못했습니다.',

    // 프로필 카드 기본 정보
    name: user?.name ?? '',
    employeeNo: user?.employeeNo ?? '',
    statusLabel: user ? USER_STATUS_LABEL[user.status] : '',
    statusTone: user ? USER_STATUS_TONE[user.status] : 'neutral',
    joinedAt: user ? formatDate(user.createdAt) : '',
    profileMeta: user ? toProfileMeta(user) : [],
    infoItems: user ? toInfoItems(user) : [],

    // 최근 로그인 기록 카드
    loginHistoryRows: toLoginHistoryRows(loginHistory.data ?? []),
    isLoginHistoryLoading: loginHistory.isPending,
    isLoginHistoryError: loginHistory.isError,
    retryLoginHistory: () => void loginHistory.refetch(),

    // 수정 폼
    startEdit,
    register,
    errors,
    nameMaxLength: USER_NAME_MAX_LENGTH,
    tenancyId,
    tenancyOptions,
    isTenancyLoading: branches.isLoading,
    tenancyLoadError: branches.isError ? '지점 목록을 불러오지 못했습니다' : '',
    changeTenancy,
    role,
    roleOptions,
    changeRole: (next: Role | '') => setValue('role', next, setOptions),
    position,
    positionOptions: toPositionOptions(position),
    changePosition: (next: string) => setValue('position', next, setOptions),
    formErrorMessage: toFormErrorMessage(updateUser.error),
    isSaving: updateUser.isPending,
    save: handleSubmit(save),
    cancelEdit,
    isDiscardConfirmOpen,
    keepEditing: () => setIsDiscardConfirmOpen(false),
    discard: () => {
      setIsDiscardConfirmOpen(false)
      setIsEditing(false)
    },

    // 비활성화 · 활성화 버튼 (지금 상태 기준)
    statusActionLabel: isInactive ? '활성화' : '비활성화',
    isStatusActionDisabled: isSelf,
    statusActionTitle: isSelf ? '본인 계정은 비활성화할 수 없습니다' : '',
    isDeactivateAction: !isInactive,
    openStatusChange: () => {
      setStatusError('')
      setStatusIntent(isInactive ? STATUS_INTENT.ACTIVATE : STATUS_INTENT.DEACTIVATE)
    },
    // 확인창 (열 때 고정한 의도 기준)
    isStatusConfirmOpen: statusIntent !== null,
    isDeactivateConfirm: statusIntent === STATUS_INTENT.DEACTIVATE,
    statusConfirmLabel: statusIntent === STATUS_INTENT.ACTIVATE ? '활성화' : '비활성화',
    statusError,
    isChangingStatus: changeStatus.isPending,
    closeStatusChange: () => {
      if (!changeStatus.isPending) setStatusIntent(null)
    },
    confirmStatusChange,

    // 비밀번호 초기화
    openReset: () => setIsResetConfirmOpen(true),
    isResetDisabled: isSelf,
    resetTitle: isSelf ? '본인 비밀번호는 내 정보에서 변경하세요' : '',
    isResetConfirmOpen,
    isResetting: resetPassword.isPending,
    closeReset: () => {
      if (!resetPassword.isPending) setIsResetConfirmOpen(false)
    },
    confirmReset,
    issuedPassword,
    closeIssuedPassword: () => setIssuedPassword(null),
  }
}
