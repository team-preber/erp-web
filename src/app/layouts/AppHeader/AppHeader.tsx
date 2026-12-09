import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { LogOut, UserRound } from 'lucide-react'
import { ROUTES } from '@/shared/constants/routes'
import styles from './AppHeader.module.css'

type AppHeaderProps = {
  title: string
  userName: string
  /** 프로필 사진 주소. 없으면 기본 사람 아이콘을 보여 준다 */
  profileImageUrl?: string
  // <- NotificationDropdown 들어가야 함
  notificationSlot?: ReactNode
  onLogout: () => void
}

export function AppHeader({
  title,
  userName,
  profileImageUrl,
  notificationSlot,
  onLogout,
}: AppHeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.actions}>
        {notificationSlot && (
          <>
            {notificationSlot}
            <span className={styles.divider} aria-hidden />
          </>
        )}
        <Link to={ROUTES.myPage} className={styles.user} title="마이페이지로 이동">
          <span className={styles.avatar} aria-hidden>
            {profileImageUrl ? (
              <img className={styles.avatarImage} src={profileImageUrl} alt="" />
            ) : (
              <UserRound className={styles.icon} />
            )}
          </span>
          <span className={styles.userName}>{userName}</span>
        </Link>
        <span className={styles.divider} aria-hidden />
        <button type="button" className={styles.logoutButton} onClick={onLogout}>
          <LogOut className={styles.icon} aria-hidden />
          로그아웃
        </button>
      </div>
    </header>
  )
}
