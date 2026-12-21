import type { FieldOutboundPeriod } from '@/features/dashboard/model/dashboard.constants'
import type {
  BranchFieldOutbound,
  BranchFieldOutboundDto,
  BranchLowStock,
  BranchLowStockDto,
} from '@/features/dashboard/model/dashboard.types'
import { client } from '@/shared/api/client'
import type { ApiResponse } from '@/shared/api/types'
import { unwrap } from '@/shared/api/unwrap'

const BASE_URL = '/dashboard/branch'

function toBranchFieldOutbound(dto: BranchFieldOutboundDto): BranchFieldOutbound {
  return {
    ...dto,
    movements: dto.movements.map((movement) => ({
      ...movement,
      itemName: movement.itemName ?? '',
      unit: movement.unit ?? '',
      memo: movement.memo ?? '',
    })),
  }
}

function toBranchLowStock(dto: BranchLowStockDto): BranchLowStock {
  return {
    ...dto,
    items: dto.items.map((item) => ({
      ...item,
      itemName: item.itemName ?? '',
      unit: item.unit ?? '',
    })),
  }
}

// API DA-04 현장 출고 내역. 창고는 토큰의 소속 지점으로 고정
async function getBranchFieldOutbounds(
  period: FieldOutboundPeriod,
  signal?: AbortSignal,
): Promise<BranchFieldOutbound> {
  const response = await client.get<ApiResponse<BranchFieldOutboundDto>>(
    `${BASE_URL}/field-outbounds`,
    { params: { period }, signal },
  )
  return toBranchFieldOutbound(unwrap(response))
}

// API DA-05 부족 재고 (페이징 없음)
async function getBranchLowStocks(signal?: AbortSignal): Promise<BranchLowStock> {
  const response = await client.get<ApiResponse<BranchLowStockDto>>(`${BASE_URL}/low-stocks`, {
    signal,
  })
  return toBranchLowStock(unwrap(response))
}

export const dashboardRepository = {
  getBranchFieldOutbounds,
  getBranchLowStocks,
}
