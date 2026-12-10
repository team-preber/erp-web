import type { AxiosResponse } from 'axios'
import type { ApiResponse } from '@/shared/api/types.ts'

/** 공통 성공 응답 래퍼({status, data})에서 data만 꺼낸다 */
export function unwrap<T>(response: AxiosResponse<ApiResponse<T>>): T {
  return response.data.data
}
