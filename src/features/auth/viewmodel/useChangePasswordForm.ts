import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import type { PasswordRuleItem, PasswordRuleStatus } from '@/features/auth/model/auth.types'
import { useChangePassword } from '@/features/auth/model/authQueries'
import {
  CHANGE_PASSWORD_FORM_DEFAULT_VALUES,
  changePasswordFormSchema,
  PASSWORD_RULES,
  type ChangePasswordFormValues,
  PASSWORD_MAX_LENGTH,
} from '@/features/auth/model/changePasswordForm.schema'
import { isApiError } from '@/shared/api/apiError'
import { CHANGE_PASSWORD_FIELD_ERROR } from '@/features/auth/model/auth.constants.ts'

function isFormField(field: string): field is keyof ChangePasswordFormValues {
  return field in CHANGE_PASSWORD_FORM_DEFAULT_VALUES
}

function toRuleStatus(isMet: boolean, isIdle: boolean): PasswordRuleStatus {
  if (isMet) return 'met'
  return isIdle ? 'idle' : 'unmet'
}

/** 칸에 붙일 수 있는 400 에러는 칸에, 나머지만 폼 아래에 표시한다 */
function toFormErrorMessage(error: Error | null): string {
  if (!error) return ''
  if (isApiError(error)) {
    const isFieldError =
      error.fieldErrors.length > 0 || CHANGE_PASSWORD_FIELD_ERROR[error.code] !== undefined
    return isFieldError ? '' : error.message
  }
  return '비밀번호를 변경하지 못했습니다. 잠시 후 다시 시도하세요'
}

type UseChangePasswordFormOptions = {
  /** 변경 성공 후 할 일 (모달 닫기 · 토스트 등) */
  onSuccess?: () => void
}

/** 비밀번호 변경 폼 공통 부분. AU-02 페이지와 MY-01 모달의 ViewModel이 같이 쓴다 */
export function useChangePasswordForm({ onSuccess }: UseChangePasswordFormOptions = {}) {
  // 1. 훅
  const changePassword = useChangePassword()
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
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

  // 3. 동작
  const submit = (values: ChangePasswordFormValues) => {
    changePassword.mutate(
      { currentPassword: values.currentPassword, newPassword: values.newPassword },
      {
        onSuccess,
        // 400 fieldErrors → 해당 칸 아래에 표시 (예: 현재 비밀번호 불일치)
        // 400 → 해당 칸 아래에 표시. 명세의 오류 코드를 먼저 보고, 없으면 fieldErrors를 쓴다
        onError: (error) => {
          if (!isApiError(error)) return
          const codeError = CHANGE_PASSWORD_FIELD_ERROR[error.code]
          if (codeError) {
            setError(codeError.field, { message: codeError.message }, { shouldFocus: true })
            return
          }
          for (const { field, message } of error.fieldErrors) {
            if (isFormField(field)) setError(field, { message })
          }
        },
      },
    )
  }

  return {
    register,
    errors,
    isDirty,
    passwordRules,
    passwordMaxLength: PASSWORD_MAX_LENGTH,
    confirmError:
      errors.newPasswordConfirm?.message ??
      (isConfirmFilled && !isMatch ? '비밀번호가 일치하지 않습니다' : undefined),
    confirmHint: isMatch ? '일치합니다' : undefined,
    errorMessage: toFormErrorMessage(changePassword.error),
    canSubmit: currentPassword.length > 0 && ruleChecks.every((rule) => rule.isMet),
    isSubmitting: changePassword.isPending,
    isSuccess: changePassword.isSuccess,
    submit: handleSubmit(submit),
  }
}
