import { useEffect, useEffectEvent, useRef } from 'react'

// 처리 중인 상세를 다시 조회하는 간격 (서버가 비동기로 상태를 끝내는 동안)
export const PROCESSING_REFETCH_MS = 2000

type UseProcessingSettledParams<S extends string> = {
  // 같은 대상인지 구분하는 값 (주문 ID). 바뀌면 처음부터 다시 본다
  key: unknown
  status: S | undefined
  isProcessing: (status: S) => boolean
  // from: 끝나기 직전의 처리 중 상태, to: 끝난 뒤 상태 (최종 상태 또는 되돌아간 상태)
  onSettled: (from: S, to: S) => void
}

/** 처리 중이던 상태가 처리 중이 아닌 상태로 바뀌는 순간 onSettled를 한 번 부른다 */
export function useProcessingSettled<S extends string>({
  key,
  status,
  isProcessing,
  onSettled,
}: UseProcessingSettledParams<S>) {
  const last = useRef<{ key: unknown; status: S | undefined }>({ key, status })

  const check = useEffectEvent((from: S, to: S) => {
    if (isProcessing(from) && !isProcessing(to)) onSettled(from, to)
  })

  useEffect(() => {
    const previous = last.current
    last.current = { key, status }
    if (previous.key !== key || previous.status === undefined || status === undefined) return
    if (previous.status !== status) check(previous.status, status)
  }, [key, status])
}
