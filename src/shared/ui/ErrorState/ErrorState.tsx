import { TriangleAlert } from 'lucide-react'
import { Button } from '@/shared/ui/Button/Button'
import styles from './ErrorState.module.css'

type ErrorStateProps = {
  message: string
  onRetry: () => void
}

// 조회 실패를 영역 안에 보여주고 다시 시도할 수 있게 한다
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className={styles.errorState} role="alert">
      <TriangleAlert className={styles.icon} aria-hidden />
      <p className={styles.message}>{message}</p>
      <Button type="button" variant="secondary" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  )
}
