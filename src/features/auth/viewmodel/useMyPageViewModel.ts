import { useState } from 'react'
import { useMyLoginHistories, useMyProfile } from '@/features/auth/model/authQueries'
import { toLoginHistoryRows } from '@/shared/auth/loginHistory'
import { ROLE_LABEL } from '@/shared/auth/permissions'
import { formatDate } from '@/shared/lib/format/date'

const EMPTY_VALUE = '—'

export function useMyPageViewModel() {
  // 1. 훅
  const profileQuery = useMyProfile()
  const loginHistoryQuery = useMyLoginHistories()
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)

  // 2. 계산값
  const profile = profileQuery.data
  // 불러오는 동안에도 6칸을 먼저 그려 둬서 화면이 밀리지 않게 한다
  const infoFields = [
    { label: '이름', value: profile?.name ?? '' },
    { label: '사번', value: profile?.employeeNo ?? '' },
    { label: '소속', value: profile?.tenancy.name ?? '' },
    { label: '권한', value: profile ? ROLE_LABEL[profile.role] : '' },
    { label: '직급', value: profile ? profile.position || EMPTY_VALUE : '' },
    { label: '가입일', value: profile ? formatDate(profile.createdAt) : '' },
  ]

  return {
    isError: profileQuery.isError,
    retry: () => profileQuery.refetch(),
    name: profile?.name ?? '',
    infoFields,
    passwordChangedLabel: profile?.passwordChangedAt
      ? formatDate(profile.passwordChangedAt)
      : '변경 이력 없음',
    // 최근 로그인 기록 카드
    loginHistoryRows: toLoginHistoryRows(loginHistoryQuery.data ?? []),
    isLoginHistoryLoading: loginHistoryQuery.isPending,
    isLoginHistoryError: loginHistoryQuery.isError,
    retryLoginHistory: () => void loginHistoryQuery.refetch(),
    isPasswordModalOpen,
    openPasswordModal: () => setIsPasswordModalOpen(true),
    closePasswordModal: () => setIsPasswordModalOpen(false),
  }
}
