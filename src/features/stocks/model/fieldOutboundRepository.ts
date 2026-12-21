// src/features/stocks/model/fieldOutboundRepository.ts (새 파일 전체)
import type {
  FieldOutboundDto,
  FieldOutboundRequest,
  FieldOutboundResult,
} from '@/features/stocks/model/fieldOutbound.types'
import { client } from '@/shared/api/client'
import type { ApiResponse } from '@/shared/api/types'
import { unwrap } from '@/shared/api/unwrap'

function toFieldOutboundResult(dto: FieldOutboundDto): FieldOutboundResult {
  return {
    referenceNumber: dto.referenceNumber,
    itemCount: dto.lines.length,
    totalQuantity: dto.totalQuantity,
    totalAmount: dto.totalAmount ?? null,
  }
}

// 현장 출고 등록. 같은 제출의 재시도는 같은 Idempotency-Key로 보내 두 번 출고되지 않게 한다
async function register(
  request: FieldOutboundRequest,
  idempotencyKey: string,
): Promise<FieldOutboundResult> {
  const response = await client.post<ApiResponse<FieldOutboundDto>>(
    '/stocks/field-outbounds',
    request,
    { headers: { 'Idempotency-Key': idempotencyKey } },
  )
  return toFieldOutboundResult(unwrap(response))
}

export const fieldOutboundRepository = { register }
