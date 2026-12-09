import { MutationCache, QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/shared/api/apiError'
import { toast } from '@/shared/ui'

// mutation마다 meta로 공통 처리를 끌 수 있게 타입을 등록한다
declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** 실패를 폼 안에 직접 보여 주는 mutation(로그인 · 비밀번호 변경 등)은 공통 토스트를 띄우지 않는다 */
      skipErrorToast?: boolean
    }
  }
}

const MUTATION_ERROR_FALLBACK = '요청을 처리하지 못했습니다. 잠시 후 다시 시도하세요'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 4xx는 다시 보내도 결과가 같으므로 재시도하지 않는다. 네트워크 오류 · 5xx만 1번 더
      retry: (failureCount, error) => {
        if (isApiError(error) && error.status >= 400 && error.status < 500) return false
        return failureCount < 1
      },
      staleTime: 30_000,
    },
  },
  mutationCache: new MutationCache({
    onError: (error, _variables, _onMutateResult, mutation) => {
      if (mutation.meta?.skipErrorToast) return
      toast.error(isApiError(error) ? error.message : MUTATION_ERROR_FALLBACK)
    },
  }),
})
