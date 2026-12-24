import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { authKeys } from '@/features/auth/model/authKeys'
import { AUTH_EVENT, notifyOtherTabs } from '@/shared/auth/authChannel'
import { authRepository } from '@/features/auth/model/authRepository'
import { getSessionVersion, useAuthStore } from '@/shared/auth/authStore'
import { LOGIN_HISTORY_SIZE } from '@/shared/auth/loginHistory'

/** AU-01 로그인 성공하면 세션을 스토어에 저장한다 */
export function useLogin() {
  const queryClient = useQueryClient()
  const startSession = useAuthStore((state) => state.startSession)
  return useMutation({
    mutationFn: authRepository.login,
    meta: { skipErrorToast: true },
    onSuccess: (session) => {
      // refresh 실패 등으로 남은 이전 세션의 조회 결과가 새 사용자에게 보이지 않게 한다
      queryClient.clear()
      startSession(session)
      notifyOtherTabs(AUTH_EVENT.LOGIN)
    },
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
      notifyOtherTabs(AUTH_EVENT.LOGOUT)
    },
  })
}

/** AU-04 비밀번호 변경. 응답으로 받은 새 세션을 저장하고 내 정보(변경일)를 다시 조회한다 */
export function useChangePassword() {
  const queryClient = useQueryClient()
  const startSession = useAuthStore((state) => state.startSession)
  return useMutation({
    mutationFn: authRepository.changePassword,
    meta: { skipErrorToast: true },
    // 요청을 보낼 때의 세션 번호를 저장한다
    onMutate: () => ({ sessionVersion: getSessionVersion() }),
    onSuccess: async (session, _variables, onMutateResult) => {
      // 요청 중에 로그아웃했거나 새로 로그인했으면 이 응답은 버린다
      if (onMutateResult?.sessionVersion !== getSessionVersion()) return
      // 서버가 refresh 계열을 새로 만들었으므로 새 세션으로 시작한다 (진행 중이던 옛 refresh 결과는 버려진다)
      startSession(session)
      notifyOtherTabs(AUTH_EVENT.PASSWORD_CHANGED)
      await queryClient.invalidateQueries({ queryKey: authKeys.me() })
    },
  })
}

/** U1 내 정보 (MY-01) */
export function useMyProfile() {
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: ({ signal }) => authRepository.getMe(signal),
  })
}

/** US-02 내 최근 로그인 기록 (MY-01) */
export function useMyLoginHistories() {
  return useQuery({
    queryKey: authKeys.myLoginHistories(),
    queryFn: ({ signal }) => authRepository.getMyLoginHistories(LOGIN_HISTORY_SIZE, signal),
  })
}
