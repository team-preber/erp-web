import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'
import type { PasswordRuleItem, PasswordRuleStatus } from '@/features/auth/model/auth.types'
import { useChangePassword, useLogout } from '@/features/auth/model/authQueries'
import {
  CHANGE_PASSWORD_FORM_DEFAULT_VALUES,
  changePasswordFormSchema,
  PASSWORD_RULES,
  type ChangePasswordFormValues,
} from '@/features/auth/model/changePasswordForm.schema'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { isBranchRole } from '@/shared/auth/permissions'
import { ROUTES } from '@/shared/constants/routes'

function isFormField(field: string): field is keyof ChangePasswordFormValues {
  return field in CHANGE_PASSWORD_FORM_DEFAULT_VALUES
}

function toRuleStatus(isMet: boolean, isIdle: boolean): PasswordRuleStatus {
  if (isMet) return 'met'
  return isIdle ? 'idle' : 'unmet'
}

/** 칸에 붙일 수 있는 400 에러는 칸에, 나머지만 폼 위에 표시한다 */
function toFormErrorMessage(error: Error | null): string {
  if (!error) return ''
  if (isApiError(error)) return error.fieldErrors.length > 0 ? '' : error.message
  return '비밀번호를 변경하지 못했습니다. 잠시 후 다시 시도하세요'
}

export function useChangePasswordViewModel() {
  // 1. 훅
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const changePassword = useChangePassword()
  const logout = useLogout()
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: CHANGE_PASSWORD_FORM_DEFAULT_VALUES,
  })
  const [currentPassword, newPassword, newPasswordConfirm] = useWatch({
    control,
    name: ['currentPassword', 'newPassword', 'newPasswordConfirm'],
  })

  // 2. 계산값
  const isConfirmFilled = newPasswordConfirm.length > 0
  const isMatch = isConfirmFilled && newPasswordConfirm === newPassword
  const ruleChecks = [
    ...PASSWORD_RULES.map((rule) => ({
      id: rule.id,
      label: rule.label,
      isMet: rule.test(newPassword),
    })),
    { id: 'match', label: '새 비밀번호 일치', isMet: isMatch },
  ]
  const passwordRules: PasswordRuleItem[] = ruleChecks.map(({ id, label, isMet }) => ({
    id,
    label,
    status: toRuleStatus(isMet, newPassword.length === 0),
  }))
  const isDone = changePassword.isSuccess
  // 강제 변경 대상이 아니면 이 화면에 머물 이유가 없다.
  // 단, 성공 직후에는 refresh로 shouldChangePassword가 false가 되므로 완료 화면은 예외
  const shouldRedirectHome = !user?.shouldChangePassword && !isDone && !changePassword.isPending

  // 3. 동작
  const submit = (values: ChangePasswordFormValues) => {
    changePassword.mutate(
      { currentPassword: values.currentPassword, newPassword: values.newPassword },
      {
        // 400 fieldErrors → 해당 칸 아래에 표시 (예: 현재 비밀번호 불일치)
        onError: (error) => {
          if (!isApiError(error)) return
          for (const { field, message } of error.fieldErrors) {
            if (isFormField(field)) setError(field, { message })
          }
        },
      },
    )
  }

  const goHome = () => navigate('/', { replace: true })

  const logoutAndLeave = () => {
    navigate(ROUTES.login, { replace: true })
    logout.mutate()
  }

  return {
    register,
    errors,
    passwordRules,
    confirmError:
      errors.newPasswordConfirm?.message ??
      (isConfirmFilled && !isMatch ? '비밀번호가 일치하지 않습니다' : undefined),
    confirmHint: isMatch ? '일치합니다' : undefined,
    errorMessage: toFormErrorMessage(changePassword.error),
    canSubmit: currentPassword.length > 0 && ruleChecks.every((rule) => rule.isMet),
    isSubmitting: changePassword.isPending,
    isDone,
    shouldRedirectHome,
    homeLabel: user && isBranchRole(user.role) ? '지점 대시보드로 이동' : '대시보드로 이동',
    submit: handleSubmit(submit),
    goHome,
    logout: logoutAndLeave,
  }
}
