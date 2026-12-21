import clsx from 'clsx'
import { CameraOff } from 'lucide-react'
import { useState } from 'react'
import { useBarcodeCamera } from '@/shared/hooks/useBarcodeCamera'
import styles from './BarcodeCamera.module.css'

type BarcodeCameraProps = {
  isOn: boolean
  /** 영역 크기를 바꿀 때 (기본 높이 160) */
  className?: string
  onToggle: () => void
  onDetect: (value: string) => void
}

// 웹 카메라 바코드 스캔 영역. 켜면 영상 위에 인식 프레임, 끄거나 쓸 수 없으면 안내 패널
export function BarcodeCamera({ isOn, className, onToggle, onDetect }: BarcodeCameraProps) {
  // '다시 요청'을 누를 때마다 숫자를 바꿔 카메라 영역을 새로 만든다 (= 카메라를 처음부터 다시 켠다)
  const [attempt, setAttempt] = useState(0)

  if (!isOn) {
    return (
      <CameraPanel
        className={className}
        text="카메라가 꺼져 있습니다. 스캐너, 직접 입력은 계속 사용할 수 있습니다."
        buttonLabel="카메라 켜기"
        onClick={onToggle}
      />
    )
  }
  return (
    <CameraView
      key={attempt}
      className={className}
      onTurnOff={onToggle}
      onRetry={() => setAttempt((count) => count + 1)}
      onDetect={onDetect}
    />
  )
}

type CameraViewProps = {
  className?: string
  onTurnOff: () => void
  onRetry: () => void
  onDetect: (value: string) => void
}

function CameraView({ className, onTurnOff, onRetry, onDetect }: CameraViewProps) {
  // 읽을 때마다 늘어나는 번호. 프레임을 새로 그려 초록 반짝임을 다시 재생한다
  const [detectCount, setDetectCount] = useState(0)
  const { videoRef, status, isMirrored } = useBarcodeCamera((value) => {
    setDetectCount((count) => count + 1)
    onDetect(value)
  })

  if (status === 'denied' || status === 'unavailable') {
    return (
      <CameraPanel
        className={className}
        text="이 브라우저에서 카메라를 사용할 수 없습니다 (권한 거부, 미지원)."
        buttonLabel="카메라 권한 다시 요청"
        onClick={onRetry}
      />
    )
  }

  return (
    <div className={clsx(styles.view, className)}>
      {/* 소리 없는 실시간 영상이라 자막 트랙이 필요 없다 */}
      {/* 좌우 반전은 화면 표시만 바뀌고, 바코드 판독은 원래 영상으로 한다 */}
      <video ref={videoRef} className={styles.video} data-mirrored={isMirrored} muted playsInline />
      <button type="button" className={styles.offButton} onClick={onTurnOff}>
        카메라 끄기
      </button>
      <div
        key={detectCount}
        className={clsx(styles.frame, detectCount > 0 && styles.frameFlash)}
        aria-hidden
      />
      <span className={styles.caption}>바코드를 프레임 안에 맞추면 자동 인식됩니다</span>
    </div>
  )
}

type CameraPanelProps = {
  className?: string
  text: string
  buttonLabel: string
  onClick: () => void
}

function CameraPanel({ className, text, buttonLabel, onClick }: CameraPanelProps) {
  return (
    <div className={clsx(styles.panel, className)}>
      <CameraOff className={styles.panelIcon} aria-hidden />
      <p className={styles.panelText}>{text}</p>
      <button type="button" className={styles.panelButton} onClick={onClick}>
        {buttonLabel}
      </button>
    </div>
  )
}
