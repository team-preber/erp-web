import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router'
import {
  AFFILIATION_GUIDE,
  AFFILIATION_OPTIONS,
  LOGIN_ERROR_MESSAGE,
} from '@/features/auth/model/auth.constants'
import { useLogin } from '@/features/auth/model/authQueries'
import {
  LOGIN_FORM_DEFAULT_VALUES,
  loginFormSchema,
  toLoginRequest,
  type LoginFormValues,
} from '@/features/auth/model/loginForm.schema'
import { isApiError } from '@/shared/api/apiError'
import { ROUTES } from '@/shared/constants/routes'

/** 외부 주소로 보내는 오픈 리다이렉트를 막는다. 앱 내부 경로만 허용 */
function getSafeRedirect(redirect: string | null): string {
  if (!redirect || !redirect.startsWith('/') || redirect.startsWith('//')) return '/'
  return redirect
}

/** 아는 오류 코드는 정해 둔 문구로, 그 밖에는 서버 메시지로 */
function toLoginErrorMessage(error: Error): string {
  if (!isApiError(error)) return '로그인하지 못했습니다. 잠시 후 다시 시도하세요'
  return LOGIN_ERROR_MESSAGE[error.code] ?? error.message
}

export function useLoginViewModel() {
  // 1. 훅
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const login = useLogin()
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: LOGIN_FORM_DEFAULT_VALUES,
  })
  const affiliation = useWatch({ control, name: 'affiliation' })

  // 3. 동작
  const submit = (values: LoginFormValues) => {
    login.mutate(toLoginRequest(values), {
      // 훅의 onSuccess(startSession)가 먼저 실행된 뒤 이 콜백이 실행된다
      onSuccess: ({ user }) => {
        const to = user.shouldChangePassword
          ? ROUTES.changePassword
          : getSafeRedirect(searchParams.get('redirect'))
        navigate(to, { replace: true })
      },
    })
  }

  return {
    register,
    control,
    errors,
    affiliationOptions: AFFILIATION_OPTIONS,
    affiliationGuide: AFFILIATION_GUIDE[affiliation],
    errorMessage: login.error ? toLoginErrorMessage(login.error) : '',
    isSubmitting: login.isPending,
    submit: handleSubmit(submit),
  }
}
