import clsx from 'clsx'
import type { FormEvent } from 'react'
import type { ScanMessage } from '@/features/stocks/viewmodel/useFieldOutboundViewModel'
import { BarcodeCamera, InputBox } from '@/shared/ui'
import styles from './FieldOutboundScanCard.module.css'

type FieldOutboundScanCardProps = {
  code: string
  message: ScanMessage | null
  isDisabled: boolean
  isCameraOn: boolean
  onCodeChange: (code: string) => void
  onSubmit: () => void
  onCameraToggle: () => void
  onBarcodeDetect: (value: string) => void
}

// 바코드 스캔 카드. USB · 블루투스 스캐너는 키보드처럼 글자를 넣고 Enter를 누르므로 입력칸 하나로 받는다
export function FieldOutboundScanCard({
  code,
  message,
  isDisabled,
  isCameraOn,
  onCodeChange,
  onSubmit,
  onCameraToggle,
  onBarcodeDetect,
}: FieldOutboundScanCardProps) {
  // 3. 핸들러
  // form submit으로 Enter와 '추가' 버튼을 함께 처리한다
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit()
  }

  // 5. JSX
  return (
    <section className={styles.card} aria-labelledby="so7-scan">
      <div className={styles.cardHeader}>
        <h2 id="so7-scan" className={styles.cardTitle}>
          바코드 스캔
        </h2>
      </div>
      <div className={styles.body}>
        <BarcodeCamera
          className={styles.camera}
          isOn={isCameraOn}
          onToggle={onCameraToggle}
          onDetect={onBarcodeDetect}
        />
        <form className={styles.field} onSubmit={handleSubmit}>
          <label htmlFor="so7-code" className={styles.label}>
            스캐너, 직접 입력
          </label>
          <div className={styles.inputRow}>
            <InputBox
              id="so7-code"
              className={styles.input}
              isMonospace
              autoComplete="off"
              placeholder="부품코드 입력 또는 스캐너로 읽은 뒤 Enter"
              value={code}
              disabled={isDisabled}
              onChange={(event) => onCodeChange(event.target.value)}
            />
            {/* 디자인: 네이비 외곽선 버튼 (등록 버튼과 구분) */}
            <button type="submit" className={styles.addButton} disabled={isDisabled}>
              추가
            </button>
          </div>
        </form>
        {/* 스캔 결과는 화면 읽기 프로그램도 읽도록 status 영역에 */}
        {/* key가 스캔마다 바뀌어 박스를 새로 그리므로, 같은 문구여도 반짝임이 다시 재생된다 */}
        <p
          key={message?.id ?? 0}
          role="status"
          aria-live="polite"
          className={clsx(styles.message, message && [styles[message.tone], styles.flash])}
        >
          {message?.text ?? '스캔 결과가 여기에 표시됩니다'}
        </p>
      </div>
    </section>
  )
}
