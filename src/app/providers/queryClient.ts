import { MutationCache, QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/shared/api/apiError'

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
    // TODO(지석): shared/ui Toast가 생기면 변경 실패 공통 Toast 연결 (로그인처럼 폼에 표시하는 mutation은 제외)
    onError: () => {},
  }),
})
