import { useNavigate } from 'react-router'
import { useLogout } from '@/features/auth/model/authQueries'
import { useChangePasswordForm } from '@/features/auth/viewmodel/useChangePasswordForm'
import { useAuthStore } from '@/shared/auth/authStore'
import { isBranchRole } from '@/shared/auth/permissions'
import { ROUTES } from '@/shared/constants/routes'

export function useChangePasswordViewModel() {
  // 1. 훅
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const logout = useLogout()
  const form = useChangePasswordForm()

  // 2. 계산값
  const isDone = form.isSuccess
  // 강제 변경 대상이 아니면 이 화면에 머물 이유가 없다.
  // 단, 성공 직후에는 응답으로 받은 새 세션으로 shouldChangePassword가 false가 되므로 완료 화면은 예외
  const shouldRedirectHome = !user?.shouldChangePassword && !isDone && !form.isSubmitting

  // 3. 동작
  const goHome = () => navigate('/', { replace: true })

  const logoutAndLeave = () => {
    navigate(ROUTES.login, { replace: true })
    logout.mutate()
  }

  return {
    ...form,
    isDone,
    shouldRedirectHome,
    homeLabel: user && isBranchRole(user.role) ? '지점 대시보드로 이동' : '대시보드로 이동',
    goHome,
    logout: logoutAndLeave,
  }
}
