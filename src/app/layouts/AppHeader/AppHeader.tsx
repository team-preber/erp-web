import { Link } from 'react-router'
import { LogOut, UserRound } from 'lucide-react'
import { ROUTES } from '@/shared/constants/routes'
import { Badge } from '@/shared/ui'
import styles from './AppHeader.module.css'

// 화면 제목은 각 화면 본문에 있으니 헤더에는 사용자 정보와 로그아웃만 둔다
type AppHeaderProps = {
  userName: string
  /** 이름 오른쪽 권한 배지 (예: 지점 매니저) */
  roleLabel: string
  /** 프로필 사진 주소. 없으면 기본 사람 아이콘을 보여 준다 */
  profileImageUrl?: string
  onLogout: () => void
}

export function AppHeader({ userName, roleLabel, profileImageUrl, onLogout }: AppHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.actions}>
        <Link to={ROUTES.myPage} className={styles.user} title="마이페이지로 이동">
          <span className={styles.avatar} aria-hidden>
            {profileImageUrl ? (
              <img className={styles.avatarImage} src={profileImageUrl} alt="" />
            ) : (
              <UserRound className={styles.icon} />
            )}
          </span>
          <span className={styles.userName}>{userName}</span>
          <Badge tone="primary">{roleLabel}</Badge>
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
