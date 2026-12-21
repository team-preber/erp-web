import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button, toast } from '@/shared/ui'
import styles from './TemporaryPasswordBox.module.css'

type TemporaryPasswordBoxProps = {
  temporaryPassword: string
}

// 임시 비밀번호 1회 표시 + 복사. 창을 닫으면 다시 볼 수 없다는 경고를 함께 보여 준다
export function TemporaryPasswordBox({ temporaryPassword }: TemporaryPasswordBoxProps) {
  // 1. 훅
  const [isCopied, setIsCopied] = useState(false)

  // 3. 핸들러
  const handleCopy = () => {
    navigator.clipboard
      .writeText(temporaryPassword)
      .then(() => setIsCopied(true))
      .catch(() => toast.error('복사하지 못했습니다. 직접 선택해 복사하세요'))
  }

  // 5. JSX
  return (
    <div className={styles.wrap}>
      <span className={styles.label}>임시 비밀번호</span>
      <div className={styles.box}>
        <code className={styles.password}>{temporaryPassword}</code>
        <Button type="button" variant="secondary" onClick={handleCopy}>
          {isCopied ? (
            <Check className={styles.icon} aria-hidden />
          ) : (
            <Copy className={styles.icon} aria-hidden />
          )}
          {isCopied ? '복사됨' : '복사'}
        </Button>
      </div>
      <p className={styles.warning}>이 창을 닫으면 임시 비밀번호를 다시 확인할 수 없습니다.</p>
    </div>
  )
}
