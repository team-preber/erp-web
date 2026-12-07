import type { ReactNode } from 'react'
import { LogOut } from 'lucide-react'
import styles from './AppHeader.module.css'

type AppHeaderProps = {
    title: string
    userName: string
    orgName: string
    roleLabel: string
    // <- NotificationDropdown 들어가야 함
    notificationSlot?: ReactNode
    onLogout: () => void
}

export function AppHeader({
                              title,
                              userName,
                              orgName,
                              roleLabel,
                              notificationSlot,
                              onLogout,
                          }: AppHeaderProps) {
    return (
        <header className={styles.header}>
            <h1 className={styles.title}>{title}</h1>
            <div className={styles.actions}>
                {notificationSlot}
                <div className={styles.user}>
                    <span className={styles.userName}>{userName}</span>
                    <span className={styles.userMeta}>
            {orgName} · {roleLabel}
          </span>
                </div>
                <button type="button" className={styles.logoutButton} onClick={onLogout}>
                    <LogOut className={styles.icon} aria-hidden />
                    로그아웃
                </button>
            </div>
        </header>
    )
}
