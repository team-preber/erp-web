import { formatDateTime } from '@/shared/lib/format/date'
import { toBrowserLabel } from '@/shared/lib/format/userAgent'
import type { LoginHistoryRow } from '@/shared/ui'
import { EMPTY_TEXT } from '@/shared/lib/format/empty'

// US-02 내 기록(MY-01, auth) · US-06 사용자 기록(US-03, users) 공통.
// 두 도메인이 같은 단계라 서로 import할 수 없어서 shared에 둔다

// 카드에 보여 줄 개수 (서버 기본 5, 최대 20)
export const LOGIN_HISTORY_SIZE = 5

export type LoginHistoryDto = {
  loggedInAt: string
  ipAddress: string | null
  userAgent: string | null
}

export type LoginHistory = {
  loggedInAt: string
  ipAddress: string
  userAgent: string
}

export function toLoginHistory(dto: LoginHistoryDto): LoginHistory {
  return {
    loggedInAt: dto.loggedInAt,
    ipAddress: dto.ipAddress ?? '',
    userAgent: dto.userAgent ?? '',
  }
}

export function toLoginHistoryRows(histories: LoginHistory[]): LoginHistoryRow[] {
  return histories.map((history, index) => ({
    // 서버가 기록 ID를 주지 않는다. 최신순으로 고정된 목록이라 일시 + 순서로 구분한다
    key: `${history.loggedInAt}-${index}`,
    loggedInAt: formatDateTime(history.loggedInAt),
    ipAddress: history.ipAddress || EMPTY_TEXT,
    browser: toBrowserLabel(history.userAgent),
    userAgent: history.userAgent,
  }))
}
