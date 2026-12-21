// src/features/stocks/model/fieldOutboundQueries.ts (새 파일 전체)
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { FieldOutboundRequest } from '@/features/stocks/model/fieldOutbound.types'
import { fieldOutboundRepository } from '@/features/stocks/model/fieldOutboundRepository'
import { stockKeys } from '@/features/stocks/model/stockKeys'

export function useRegisterFieldOutbound() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      request,
      idempotencyKey,
    }: {
      request: FieldOutboundRequest
      idempotencyKey: string
    }) => fieldOutboundRepository.register(request, idempotencyKey),
    // 재고 수량과 재고 이력이 바뀌었으니 재고 쪽 캐시를 모두 다시 받는다
    onSuccess: () => queryClient.invalidateQueries({ queryKey: stockKeys.all }),
    // 재고 부족 · 메모 누락 같은 오류는 화면 안에서 보여 주므로 공통 실패 토스트를 끈다
    meta: { skipErrorToast: true },
  })
}
