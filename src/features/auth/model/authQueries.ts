import { useMutation, useQueryClient } from '@tanstack/react-query'
import { authRepository } from '@/features/auth/model/authRepository'
import { useAuthStore } from '@/shared/auth/authStore'
import { refreshSession } from '@/shared/auth/sessionApi'

/** A1 로그인 성공하면 세션을 스토어에 저장한다 */
export function useLogin() {
  const setSession = useAuthStore((state) => state.setSession)
  return useMutation({
    mutationFn: authRepository.login,
    meta: { skipErrorToast: true },
    onSuccess: ({ accessToken, user }) => setSession(accessToken, user),
  })
}

/** A3 로그아웃 서버 응답과 상관없이 세션과 캐시를 비운다 */
export function useLogout() {
  const queryClient = useQueryClient()
  const clearSession = useAuthStore((state) => state.clearSession)
  return useMutation({
    mutationFn: authRepository.logout,
    meta: { skipErrorToast: true },
    // 실패해도(네트워크 오류 등) 이 기기에서는 로그아웃 상태가 되어야한다
    onSettled: () => {
      clearSession()
      // 다음에 로그인한 사람에게 이전 사용자의 데이터가 보이지 않게 한다
      queryClient.clear()
    },
  })
}

/** A4 비밀번호 변경 성공하면 refresh 로 바뀐 상태(Active)의 토큰과 사용자를 다시 받는다 */
export function useChangePassword() {
  return useMutation({
    mutationFn: authRepository.changePassword,
    meta: { skipErrorToast: true },
    // TODO(지석): A4 후 토큰 갱신 방식 백엔드 확인 (refresh 재호출 vs 재로그인)
    onSuccess: () => refreshSession(),
  })
}
