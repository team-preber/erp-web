import { ErrorState } from '@/shared/ui/ErrorState/ErrorState'
import styles from './LoginHistoryTable.module.css'

export type LoginHistoryRow = {
  key: string
  // 표시용 값 (포맷은 만드는 쪽에서 끝낸다)
  loggedInAt: string
  ipAddress: string
  browser: string
  // 브라우저 칸에 마우스를 올리면 보여 줄 원문
  userAgent: string
}

type LoginHistoryTableProps = {
  rows: readonly LoginHistoryRow[]
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}

// 최근 로그인 기록 표 (MY-01 내 기록 · US-03 사용자 기록 공용)
export function LoginHistoryTable({ rows, isLoading, isError, onRetry }: LoginHistoryTableProps) {
  if (isError) {
    return <ErrorState message="로그인 기록을 불러오지 못했습니다" onRetry={onRetry} />
  }
  if (!isLoading && rows.length === 0) {
    return <p className={styles.empty}>로그인 기록이 없습니다</p>
  }
  return (
    <table className={styles.table} aria-busy={isLoading}>
      <thead>
        <tr>
          <th scope="col" className={styles.th}>
            로그인 일시
          </th>
          <th scope="col" className={styles.th}>
            접속 IP
          </th>
          <th scope="col" className={styles.th}>
            브라우저
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className={styles.row}>
            <td className={styles.td}>{row.loggedInAt}</td>
            <td className={styles.mono}>{row.ipAddress}</td>
            <td className={styles.td} title={row.userAgent || undefined}>
              {row.browser}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
