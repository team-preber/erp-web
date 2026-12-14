// 지점 목록 캐시 유지 시간
import type {
  CreateUserRequest,
  UpdateUserRequest,
  User,
  UserListRequest,
} from '@/features/users/model/user.types.ts'
import {
  keepPreviousData,
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { userKeys } from '@/features/users/model/userKeys.ts'
import { userRepository } from '@/features/users/model/userRepository.ts'
import { isApiError } from '@/shared/api/apiError.ts'

const BRANCH_STALE_TIME = 10 * 60 * 1000 // 10분

// US-01 사용자 리스트 (페이징)
export function useUserList(request: UserListRequest) {
  return useQuery({
    queryKey: userKeys.list(request),
    queryFn: ({ signal }) => userRepository.getList(request, signal),
    // 다른 페이지 / 조건을 받는 동안 이전 목록을 유지해 표가 깜빡이지 않게 한다.
    placeholderData: keepPreviousData,
  })
}

// US-03 사용자 상세
export function useUser(userId: number) {
  return useQuery({
    queryKey: userKeys.detail(userId),
    queryFn: ({ signal }) => userRepository.getOne(userId, signal),
    // 없는 사용자(404)는 화면 안 오류가 아니라 라우트 오류 화면(본문 404)으로 보낸다
    throwOnError: (error) => isApiError(error) && error.status === 404,
  })
}

// U2 지점 목록 (소속 필터 / 선택지)
export function useBranches() {
  return useQuery({
    queryKey: userKeys.branches(),
    queryFn: () => userRepository.getBranches(),
    staleTime: BRANCH_STALE_TIME,
  })
}

// 수정 / 상태 변경 후 : 상세는 바로 바꾸고, 목록은 다시 받는다 (상태 필터에서 빠질 수 있어서)
function applyUpdatedUser(queryClient: QueryClient, updated: User) {
  queryClient.setQueryData(userKeys.detail(updated.id), updated)
  void queryClient.invalidateQueries({ queryKey: userKeys.lists() })
}

// US-02 사용자 등록
export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: CreateUserRequest) => userRepository.create(request),
    meta: { skipErrorToast: true }, // 검증 오류 폼에 표시 토스트알림 X,
    onSuccess: ({ user }) => {
      queryClient.setQueryData(userKeys.detail(user.id), user)
      void queryClient.invalidateQueries({ queryKey: userKeys.lists() })
    },
  })
}

// US-03 사용자 수정
export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, request }: { userId: number; request: UpdateUserRequest }) =>
      userRepository.update(userId, request),
    meta: { skipErrorToast: true },
    onSuccess: (updated) => applyUpdatedUser(queryClient, updated),
  })
}

// US-01 / US-03 활성 비활성 (실패는 토스트 알림)
export function useChangeUserStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, isActive }: { userId: number; isActive: boolean }) =>
      userRepository.changeStatus(userId, isActive),
    onSuccess: (updated) => applyUpdatedUser(queryClient, updated),
  })
}

// US-01 US-03 비밀번호 초기화 -> 임시 비밀번호
export function useResetUserPassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId: number) => userRepository.resetPassword(userId),
    onSuccess: (_temporaryPassword, userId) => {
      void queryClient.invalidateQueries({ queryKey: userKeys.detail(userId) })
      void queryClient.invalidateQueries({ queryKey: userKeys.lists() })
    },
  })
}
