import type { FieldOutboundPeriod } from '@/features/dashboard/model/dashboard.constants'
import type {
  BranchFieldOutbound,
  BranchFieldOutboundDto,
  BranchLowStock,
  BranchLowStockDto,
  DashboardOverview,
  DashboardOverviewDto,
  PendingOrder,
  PendingOrderType,
  RecentActivity,
  RecentActivityDto,
} from '@/features/dashboard/model/dashboard.types'
import { client } from '@/shared/api/client'
import type { PageResponse, ApiResponse } from '@/shared/api/types'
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

// ── 본사 대시보드 ──

// KPI. 일부 서비스가 실패하면 그 값만 null로 온다
async function getOverview(signal?: AbortSignal): Promise<DashboardOverview> {
  const response = await client.get<ApiResponse<DashboardOverviewDto>>('/dashboard/overview', {
    signal,
  })
  return unwrap(response)
}

// 페이징 처리
async function getPendingOrders(
  type: PendingOrderType,
  page: number,
  size: number,
  signal?: AbortSignal,
): Promise<PageResponse<PendingOrder>> {
  const response = await client.get<ApiResponse<PageResponse<PendingOrder>>>(
    '/sales-orders/pending',
    {
      params: {
        type,
        page,
        size,
      },
      signal,
    },
  )
  const result = unwrap(response)
  // 응답 모양이 다르면 여기서 오류를 던짐, 화면 전체가 아니라 처리 대기 카드에만 표시
  if (!Array.isArray(result.content)) throw new Error('처리 대기 발주 응답 형식이 다릅니다')
  return result
}

// 최근 7일 입출고 주문 건수
async function getRecentActivity(signal?: AbortSignal): Promise<RecentActivity> {
  const response = await client.get<ApiResponse<RecentActivityDto>>(
    '/dashboard/charts/recent-activity',
    { signal },
  )
  const data = unwrap(response)
  return {
    days: data.days,
    inboundTotal: data.totals.inboundCount,
    outboundTotal: data.totals.outboundCount,
  }
}

export const dashboardRepository = {
  getBranchFieldOutbounds,
  getBranchLowStocks,
  getOverview,
  getPendingOrders,
  getRecentActivity,
}
