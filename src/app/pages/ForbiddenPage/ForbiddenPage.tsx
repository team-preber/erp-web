import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router'
import styles from './ForbiddenPage.module.css'

export function ForbiddenPage() {
    return (
        <section className={styles.page}>
            <ShieldAlert className={styles.icon} aria-hidden />
            <p className={styles.code}>ER-403</p>
            <h2 className={styles.title}>이 화면을 볼 수 있는 권한이 없습니다</h2>
            <p className={styles.description}>
                현재 계정의 역할로는 접근할 수 없는 화면입니다. 권한이 필요하면 시스템 관리자에게
                요청하세요.
            </p>
            <Link to="/" className={styles.homeLink}>
                홈으로 이동
            </Link>
        </section>
    )
}
