import { useSearchParams } from 'react-router'

type ListParamValue = string | number
type ListParamDefaults = Record<string, ListParamValue>

function parseParams<T extends ListParamDefaults>(searchParams: URLSearchParams, defaults: T): T {
  const entries = Object.entries(defaults).map(([key, defaultValue]) => {
    const raw = searchParams.get(key)
    if (raw === null || raw === '') return [key, defaultValue]
    if (typeof defaultValue === 'number') {
      const parsed = Number(raw)
      return [key, Number.isInteger(parsed) && parsed >= 0 ? parsed : defaultValue]
    }
    return [key, raw]
  })
  // 각 값의 타입은 defaults와 같은 키 · 같은 타입으로만 채웠으므로 T로 본다
  return Object.fromEntries(entries) as T
}

// 목록의 검색, 필터, 정렬, 페이지를 URL searchParams로 관리한다.
// 기본값과 같은 값은 URL에서 빼서 주소를 짧게 유지한다. 조건이 바뀔 때 page를 1로 되돌리는 건 호출하는 쪽이 한다
export function useListParams<T extends ListParamDefaults>(defaults: T) {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = parseParams(searchParams, defaults)

  const setParams = (patch: Partial<T>) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === '' || value === defaults[key]) next.delete(key)
        else next.set(key, String(value))
      }
      return next
    })
  }

  const resetParams = () => setSearchParams(new URLSearchParams())

  return { params, setParams, resetParams }
}
