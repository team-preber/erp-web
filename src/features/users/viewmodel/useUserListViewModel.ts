import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  HQ_TENANCY,
  USER_DEFAULT_PAGE_SIZE,
  USER_LIST_DEFAULT_PARAMS,
  USER_PAGE_SIZE_OPTIONS,
  USER_ROLE_FILTER_OPTIONS,
  USER_STATUS_FILTER_OPTIONS,
  USER_STATUS_LABEL,
  USER_STATUS_TONE,
} from '@/features/users/model/user.constants'
import type { User, UserListRequest } from '@/features/users/model/user.types'
import {
  useChangeUserStatus,
  useResetUserPassword,
  useUserList,
} from '@/features/users/model/userQueries'
import { useBranchWarehouses } from '@/features/warehouses'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { ROLE, ROLE_LABEL, type Role } from '@/shared/auth/permissions'
import { TENANCY_TYPE, USER_STATUS, type UserStatus } from '@/shared/auth/types'
import { ROUTES } from '@/shared/constants/routes'
import { useListParams } from '@/shared/hooks/useListParams'
import { formatDate } from '@/shared/lib/format/date'
import { toast } from '@/shared/ui'

const EMPTY_VALUE = '—'

export type UserListRow = {
  id: number
  employeeNo: string
  name: string
  tenancyName: string
  roleLabel: string
  positionText: string
  statusLabel: string
  statusTone: 'success' | 'neutral' | 'warning'
  joinedAt: string
  isInactive: boolean
  // ⋮ 메뉴의 비밀번호 초기화 항목 (본인은 내 정보에서 변경)
  isResetDisabled: boolean
  resetTitle: string
  // ⋮ 메뉴의 비활성화 · 활성화 항목
  statusActionLabel: string
  isStatusActionDisabled: boolean
  statusActionTitle: string
}

// 비밀번호 초기화 후 한 번만 보여 줄 결과
export type IssuedPassword = {
  name: string
  employeeNo: string
  temporaryPassword: string
}

function isRole(value: string): value is Role {
  return Object.values(ROLE).some((role) => role === value)
}

function isUserStatus(value: string): value is UserStatus {
  return Object.values(USER_STATUS).some((status) => status === value)
}

function parsePageSize(size: number): number {
  return USER_PAGE_SIZE_OPTIONS.some((option) => Number(option.value) === size)
    ? size
    : USER_DEFAULT_PAGE_SIZE
}

// 소속 필터 URL 값 → 요청. 본사 = tenancyType=HQ, 지점 = warehouseId. 잘못된 값이면 조건 없이
function toTenancyFilter(tenancy: string): Pick<UserListRequest, 'tenancyType' | 'warehouseId'> {
  if (tenancy === HQ_TENANCY.id) return { tenancyType: TENANCY_TYPE.HQ }
  const warehouseId = Number(tenancy)
  return Number.isSafeInteger(warehouseId) && warehouseId > 0 ? { warehouseId } : {}
}

function toStatusActionTitle(user: User, isSelf: boolean): string {
  if (isSelf) return '본인 계정은 비활성화할 수 없습니다'
  if (user.status === USER_STATUS.PENDING)
    return '대기 계정은 첫 비밀번호 변경 후 활성 상태가 됩니다'
  return ''
}

function toRow(user: User, myId: number | undefined): UserListRow {
  const isSelf = user.id === myId
  const isInactive = user.status === USER_STATUS.INACTIVE
  return {
    id: user.id,
    employeeNo: user.employeeNo,
    name: user.name,
    tenancyName: user.tenancy.name,
    roleLabel: ROLE_LABEL[user.role],
    positionText: user.position || EMPTY_VALUE,
    statusLabel: USER_STATUS_LABEL[user.status],
    statusTone: USER_STATUS_TONE[user.status],
    joinedAt: formatDate(user.createdAt),
    isInactive,
    isResetDisabled: isSelf,
    resetTitle: isSelf ? '본인 비밀번호는 내 정보에서 변경하세요' : '',
    statusActionLabel: isInactive ? '활성화' : '비활성화',
    isStatusActionDisabled: isSelf,
    statusActionTitle: toStatusActionTitle(user, isSelf),
  }
}

export function useUserListViewModel() {
  // 1. 훅
  const navigate = useNavigate()
  const myId = useAuthStore((state) => state.user?.id)
  const { params, setParams, resetParams } = useListParams(USER_LIST_DEFAULT_PARAMS)
  const size = parsePageSize(params.size)
  // 검색어는 검색 버튼(Enter)을 누르기 전까지 입력 중인 값만 바뀐다
  const [keywordDraft, setKeywordDraft] = useState(params.q)
  // 7-5 사용자 추가 모달
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  // 비활성화 · 활성화 확인창. 서버가 막은 사유(본인 계정 등)는 창 안에 보여 준다
  const [statusTarget, setStatusTarget] = useState<User | null>(null)
  const [statusError, setStatusError] = useState('')
  // 비밀번호 초기화 확인창 → 결과(임시 비밀번호) 모달
  const [resetTarget, setResetTarget] = useState<User | null>(null)
  const [issuedPassword, setIssuedPassword] = useState<IssuedPassword | null>(null)
  const branches = useBranchWarehouses()
  const changeStatus = useChangeUserStatus()
  const resetPassword = useResetUserPassword()

  const request: UserListRequest = {
    keyword: params.q.trim() || undefined,
    role: isRole(params.role) ? params.role : undefined,
    ...toTenancyFilter(params.tenancy),
    status: isUserStatus(params.status) ? params.status : undefined,
    sort: params.sort,
    page: params.page - 1,
    size,
  }
  const userList = useUserList(request)

  // 2. 계산값
  const users = userList.data?.users ?? []
  const totalElements = userList.data?.totalElements ?? 0
  const totalPages = userList.data?.totalPages ?? 0
  const isOutOfRange = !userList.isPending && totalPages > 0 && params.page > totalPages
  const isEmpty = !userList.isPending && !userList.isError && totalElements === 0
  const tenancyOptions = [
    { value: '', label: '소속 전체' },
    { value: HQ_TENANCY.id, label: HQ_TENANCY.name },
    ...(branches.data ?? []).map((branch) => ({ value: String(branch.id), label: branch.name })),
  ]

  // 범위 밖 페이지(예: 마지막 페이지의 마지막 사용자를 비활성화 + 상태 필터)는 마지막 페이지로 보정
  useEffect(() => {
    if (isOutOfRange) setParams({ page: totalPages })
  }, [isOutOfRange, totalPages, setParams])

  // 3. 동작
  const findUser = (userId: number) => users.find((user) => user.id === userId) ?? null

  const closeStatusChange = () => {
    if (changeStatus.isPending) return
    setStatusTarget(null)
    setStatusError('')
  }

  const confirmStatusChange = () => {
    if (!statusTarget) return
    // 응답은 { id, status }뿐이라 문구에 쓸 이름은 요청할 때 잡아 둔다
    const { name } = statusTarget
    const isDeactivating = statusTarget.status !== USER_STATUS.INACTIVE
    setStatusError('')
    changeStatus.mutate(
      { userId: statusTarget.id, isActive: !isDeactivating },
      {
        onSuccess: () => {
          toast.success(
            isDeactivating
              ? `${name} 사용자를 비활성화했습니다`
              : `${name} 사용자를 다시 활성화했습니다`,
          )
          setStatusTarget(null)
        },
        // 409(본인 계정 등)는 확인창 안에, 나머지는 공통 실패 토스트가 띄운다
        onError: (error) => {
          if (isApiError(error) && error.status === 409) {
            setStatusError(error.message)
            return
          }
          setStatusTarget(null)
        },
      },
    )
  }

  const confirmReset = () => {
    if (!resetTarget) return
    const target = resetTarget
    resetPassword.mutate(target.id, {
      onSuccess: (temporaryPassword) => {
        setResetTarget(null)
        setIssuedPassword({ name: target.name, employeeNo: target.employeeNo, temporaryPassword })
      },
      // 실패 사유는 공통 실패 토스트
      onError: () => setResetTarget(null),
    })
  }

  return {
    // 상단
    openCreate: () => setIsCreateOpen(true),
    isCreateOpen,
    closeCreate: () => setIsCreateOpen(false),

    // 검색, 필터 (필터는 바꾸는 즉시 1페이지부터 다시 조회)
    keywordDraft,
    changeKeywordDraft: setKeywordDraft,
    search: () => setParams({ q: keywordDraft.trim(), page: 1 }),
    role: isRole(params.role) ? params.role : '',
    roleOptions: USER_ROLE_FILTER_OPTIONS,
    changeRole: (role: string) => setParams({ role, page: 1 }),
    tenancy: params.tenancy,
    tenancyOptions,
    changeTenancy: (tenancy: string) => setParams({ tenancy, page: 1 }),
    status: isUserStatus(params.status) ? params.status : '',
    statusOptions: USER_STATUS_FILTER_OPTIONS,
    changeStatus: (status: string) => setParams({ status, page: 1 }),
    reset: () => {
      setKeywordDraft('')
      resetParams()
    },
    isSearching: userList.isFetching,

    // 목록
    rows: users.map((user) => toRow(user, myId)),
    totalElements,
    totalPages,
    currentPage: Math.min(params.page, Math.max(totalPages, 1)),
    isLoading: userList.isPending,
    isError: userList.isError,
    errorMessage: isApiError(userList.error)
      ? userList.error.message
      : '사용자 목록을 불러오지 못했습니다.',
    retry: () => void userList.refetch(),
    isEmpty,
    goToPage: (page: number) => setParams({ page }),
    pageSize: String(size),
    pageSizeOptions: USER_PAGE_SIZE_OPTIONS,
    changePageSize: (nextSize: string) => setParams({ size: Number(nextSize), page: 1 }),

    // ⋮ 메뉴
    openDetail: (userId: number) => navigate(ROUTES.userDetail(String(userId))),
    openStatusChange: (userId: number) => {
      setStatusError('')
      setStatusTarget(findUser(userId))
    },
    openPasswordReset: (userId: number) => setResetTarget(findUser(userId)),

    // 비활성화 · 활성화 확인창
    statusTarget,
    isDeactivateTarget: statusTarget !== null && statusTarget.status !== USER_STATUS.INACTIVE,
    statusError,
    isChangingStatus: changeStatus.isPending,
    closeStatusChange,
    confirmStatusChange,

    // 비밀번호 초기화 확인창 → 결과 모달
    resetTarget,
    isResetting: resetPassword.isPending,
    closeReset: () => {
      if (!resetPassword.isPending) setResetTarget(null)
    },
    confirmReset,
    issuedPassword,
    closeIssuedPassword: () => setIssuedPassword(null),
  }
}
