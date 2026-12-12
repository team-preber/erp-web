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
// 제목 "사용자 추가" | "등록 완료"

// 텍스트 입력 필드 사번*, 이름*

// 드롭다운 선택 소속*, 권한*, 직급

// 버튼 등록, 취소

// 안내 문구

// 폼 아래 오류메시지

// 완료화면 정보 6개, 복사 밑 확인

// 폼값 사번, 이름, 소속, 권한, 직급 -> React Hook Form
// 서버 데이터: 지점 목록, 등록 요청 -> TanStackQuery (useBranches, useCreateUser)
// 화면 상태: 등록 결과, 작성 취소 확인창 열림 -> useState

// 임시 비밀번호는 1회 표시 항목이기 때문에 Query 캐시가 아닌 useState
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

// 만료 액세스 토큰 만료되면 리프레쉬 무조건 찌르기
// 리프레쉬 로테이션 구조를 사용한다면 여러 탭이 동시에 갱신 요청을 보낼때 경합이 발생할 수 있음
// WebLocks 으로 같은 출처의 요청을 직렬로 보낼 수 있음
// 기존 리프레쉬 로테이션을 안하면 사실 문제가 발생하지 않지만 보안 요쇼 강화함에 따라 프론트에 로직이 추가되어야함
// 직렬화 시킨 경우 두번쨰 요청이 첫번쨰 요청을 기다리느라 갱신이 늦어지면 그 두번쨰 요청한 탭에서 사용자가 호출 등의 요청을 하면
// 토큰이 만료되어 권한 없음 402가 뜰 수 있음
// 그렇게 됐을떄 프론트에서는 권한없음이 온다고 해서 바로 띄우는게 아니라 몇번/몇초 정도 유예기간, 반복 호출을 해서 시도를 함
// 그 동안에 사용자한테 보여줄 화면 (로딩 화면을 보여준다던가 그런 대안이 필요함)
// 끝내 리프레쉬를 못하는 경우 그떄 에러 페이지를 띄운다
// 우리의 결정은 실제 운영 환경에서 이런식으로 요청 시간이 만료되어 권한없음이 뜨기보다
// 실제 물리적으로 건물의 전원이 나가던 네트워크가 다운되는 상황이 발생할 확률이 더 크다고 판단
// 줄건 줘 마인드 이정도면 충분히 대응했다 마인드
