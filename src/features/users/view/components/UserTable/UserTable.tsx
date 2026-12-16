import clsx from 'clsx'
import { CircleCheck, CircleSlash, Eye, LockKeyhole, MoreVertical } from 'lucide-react'
import type { UserListRow } from '@/features/users/viewmodel/useUserListViewModel'
import { Badge, DropdownMenu, type DropdownMenuItem } from '@/shared/ui'
import styles from './UserTable.module.css'

const COLUMNS = [
  { key: 'employeeNo', label: '사번', className: styles.colEmployeeNo },
  { key: 'name', label: '이름' },
  { key: 'tenancy', label: '소속', className: styles.colTenancy },
  { key: 'role', label: '권한', className: styles.colRole },
  { key: 'position', label: '직급', className: styles.colPosition },
  { key: 'status', label: '상태', className: styles.colStatus },
  { key: 'joinedAt', label: '가입일', className: styles.colDate },
] as const

const SKELETON_ROW_COUNT = 6

type UserTableProps = {
  rows: readonly UserListRow[]
  isLoading: boolean
  onOpenDetail: (userId: number) => void
  onRequestPasswordReset: (userId: number) => void
  onRequestStatusChange: (userId: number) => void
}

export function UserTable({
  rows,
  isLoading,
  onOpenDetail,
  onRequestPasswordReset,
  onRequestStatusChange,
}: UserTableProps) {
  // 2. 계산값
  const getMenuItems = (row: UserListRow): DropdownMenuItem[] => [
    { key: 'detail', label: '상세 보기', icon: Eye, onSelect: () => onOpenDetail(row.id) },
    {
      key: 'reset',
      label: '비밀번호 초기화',
      icon: LockKeyhole,
      disabled: row.isResetDisabled,
      title: row.resetTitle || undefined,
      onSelect: () => onRequestPasswordReset(row.id),
    },
    {
      key: 'status',
      label: row.statusActionLabel,
      icon: row.isInactive ? CircleCheck : CircleSlash,
      tone: row.isInactive ? 'success' : 'danger',
      hasDivider: true,
      disabled: row.isStatusActionDisabled,
      title: row.statusActionTitle || undefined,
      onSelect: () => onRequestStatusChange(row.id),
    },
  ]

  // 5. JSX
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={clsx(styles.th, 'className' in column && column.className)}
              >
                {column.label}
              </th>
            ))}
            <th scope="col" className={clsx(styles.th, styles.colAction)}>
              <span className={styles.srOnly}>추가 옵션</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {isLoading
            ? Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
                <tr key={`skeleton-${index}`} className={styles.row} aria-hidden>
                  <td colSpan={COLUMNS.length + 1} className={styles.td}>
                    <span className={styles.skeleton} />
                  </td>
                </tr>
              ))
            : rows.map((row) => (
                // 행 어디를 눌러도 상세로 간다. 키보드로는 사번 버튼으로 연다
                <tr
                  key={row.id}
                  className={clsx(styles.row, styles.clickable, row.isInactive && styles.inactive)}
                  onClick={() => onOpenDetail(row.id)}
                >
                  <td className={styles.td}>
                    <button
                      type="button"
                      className={styles.employeeNoButton}
                      title="사용자 상세"
                      onClick={(event) => {
                        // 행 클릭과 겹쳐 두 번 이동하지 않게 한다
                        event.stopPropagation()
                        onOpenDetail(row.id)
                      }}
                    >
                      {row.employeeNo}
                    </button>
                  </td>
                  <td className={clsx(styles.td, styles.name)}>{row.name}</td>
                  <td className={clsx(styles.td, styles.ellipsis)} title={row.tenancyName}>
                    {row.tenancyName}
                  </td>
                  <td className={styles.td}>
                    <Badge tone="primary">{row.roleLabel}</Badge>
                  </td>
                  <td className={clsx(styles.td, styles.secondary)}>{row.positionText}</td>
                  <td className={styles.td}>
                    <Badge tone={row.statusTone}>{row.statusLabel}</Badge>
                  </td>
                  <td className={clsx(styles.td, styles.secondary)}>{row.joinedAt}</td>
                  {/* 메뉴를 열거나 고를 때 행 클릭(상세 이동)이 함께 일어나지 않게 막는다 */}
                  <td
                    className={clsx(styles.td, styles.colAction)}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <DropdownMenu
                      triggerLabel={`${row.employeeNo} 추가 옵션`}
                      triggerIcon={<MoreVertical aria-hidden />}
                      items={getMenuItems(row)}
                    />
                  </td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  )
}
