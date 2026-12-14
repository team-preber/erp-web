import { delay, type AnyHandler } from 'msw'
import { http } from 'msw/http'
import { mockVendors, toVendorOptionDto } from '@/mocks/data/vendors'
import { API_URL, errorResponse, getRequestUser, ok } from '@/mocks/mockUtils'
import { isBranchRole } from '@/shared/auth/permissions'

export const vendorHandlers: AnyHandler[] = [
  // 공급사 선택 목록 (드롭다운 전용, 페이지 없음, 이름순)
  http.get(`${API_URL}/vendors/options`, async ({ request }) => {
    await delay()
    const user = getRequestUser(request)
    if (!user) return errorResponse(401, 'UNAUTHENTICATED', '로그인이 필요합니다')
    if (isBranchRole(user.role)) return errorResponse(403, 'FORBIDDEN', '권한이 없습니다')
    const params = new URL(request.url).searchParams
    const keyword = (params.get('keyword') ?? '').trim().toLowerCase()
    const active = params.get('active')

    const vendors = mockVendors
      .filter(
        (vendor) =>
          !keyword ||
          vendor.name.toLowerCase().includes(keyword) ||
          vendor.code.toLowerCase().includes(keyword),
      )
      .filter((vendor) => active === null || String(vendor.active) === active)
      .sort((a, b) => a.name.localeCompare(b.name, 'ko') || a.id - b.id)
    return ok(vendors.map(toVendorOptionDto))
  }),
]
