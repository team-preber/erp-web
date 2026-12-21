import { useEffect, useRef, useState } from 'react'
import type { BarcodeDetector } from 'barcode-detector/ponyfill'

// 카메라 상태: 켜는 중 → 인식 중, 또는 권한 거부 · 사용 불가
export type BarcodeCameraStatus = 'starting' | 'scanning' | 'denied' | 'unavailable'

// 부품 라벨에 쓰일 수 있는 형식만 찾는다 (형식을 좁힐수록 빠르다)
const BARCODE_FORMATS = ['code_128', 'code_39', 'qr_code'] as const
// 프레임을 읽는 간격. 너무 짧으면 CPU를 많이 쓴다
const DETECT_INTERVAL_MS = 250

// 판독기(WASM 약 1MB)는 처음 카메라를 켤 때 한 번만 받는다. 실패하면 다음에 다시 시도
let detectorPromise: Promise<BarcodeDetector> | null = null

function loadDetector(): Promise<BarcodeDetector> {
  detectorPromise ??= (async () => {
    // 이 화면에서만 쓰므로 동적 import로 나눠 첫 화면 번들에 넣지 않는다
    const [{ BarcodeDetector, prepareZXingModule }, { default: wasmUrl }] = await Promise.all([
      import('barcode-detector/ponyfill'),
      import('zxing-wasm/reader/zxing_reader.wasm?url'),
    ])
    // 기본은 외부 CDN(jsDelivr)에서 받으므로, 우리 서버가 빌드에 넣어 주는 파일을 쓰게 바꾼다
    prepareZXingModule({
      overrides: {
        locateFile: (path: string, prefix: string) =>
          path.endsWith('.wasm') ? wasmUrl : prefix + path,
      },
    })
    return new BarcodeDetector({ formats: [...BARCODE_FORMATS] })
  })().catch((error: unknown) => {
    detectorPromise = null
    throw error
  })
  return detectorPromise
}

function toFailStatus(error: unknown): BarcodeCameraStatus {
  return error instanceof DOMException && error.name === 'NotAllowedError'
    ? 'denied'
    : 'unavailable'
}

// 카메라 영상에서 바코드를 읽는다. 컴포넌트가 화면에 있는 동안만 카메라를 켠다
// 같은 바코드를 계속 비추고 있으면 한 번만 알린다 (프레임에서 사라졌다 다시 보여야 다시 알림)
export function useBarcodeCamera(onDetect: (value: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState<BarcodeCameraStatus>('starting')
  // 앞쪽 카메라(노트북 웹캠)는 거울처럼 좌우를 뒤집어 보여 준다. 뒤쪽 카메라는 그대로
  const [isMirrored, setIsMirrored] = useState(true)
  // 렌더마다 바뀌는 onDetect를 카메라를 다시 켜지 않고 최신 것으로 부르기 위해 ref에 둔다
  const onDetectRef = useRef(onDetect)

  useEffect(() => {
    onDetectRef.current = onDetect
  }, [onDetect])

  useEffect(() => {
    let isCancelled = false
    let stream: MediaStream | null = null
    let timer: number | undefined
    let lastValue: string | null = null
    // 시작이 이미 실패했으면, 늦게 허용된 카메라도 바로 끈다
    let isFailed = false

    const stopStream = () => {
      stream?.getTracks().forEach((track) => track.stop())
      stream = null
    }

    const detectLoop = async (detector: BarcodeDetector) => {
      if (isCancelled) return
      const video = videoRef.current
      if (video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        try {
          const [code] = await detector.detect(video)
          const value = code?.rawValue ?? null
          if (value && value !== lastValue && !isCancelled) onDetectRef.current(value)
          lastValue = value
        } catch {
          // 한 프레임 읽기 실패는 다음 프레임에서 다시 시도한다
        }
      }
      timer = window.setTimeout(() => void detectLoop(detector), DETECT_INTERVAL_MS)
    }

    const start = async () => {
      // https · localhost가 아니거나 카메라 API가 없는 브라우저
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('unavailable')
        return
      }
      try {
        // 카메라를 받는 즉시 stream에 기록한다. 판독기 로딩이 실패해도 아래 catch · 정리 함수가 끌 수 있게
        const streamPromise = navigator.mediaDevices
          // 휴대폰 · 태블릿이면 뒤쪽 카메라
          .getUserMedia({ video: { facingMode: 'environment' } })
          .then((mediaStream) => {
            stream = mediaStream
            // 기다리는 사이 화면을 떠났거나 판독기 로딩이 먼저 실패했으면 바로 끈다
            if (isCancelled || isFailed) stopStream()
            return mediaStream
          })
        const [detector, mediaStream] = await Promise.all([loadDetector(), streamPromise])
        if (isCancelled) return
        // 웹캠은 facingMode를 알려 주지 않는 경우가 많아, 뒤쪽 카메라라고 확실할 때만 뒤집지 않는다
        const [track] = mediaStream.getVideoTracks()
        setIsMirrored(track?.getSettings().facingMode !== 'environment')
        const video = videoRef.current
        if (video) {
          video.srcObject = mediaStream
          await video.play()
        }
        setStatus('scanning')
        void detectLoop(detector)
      } catch (error) {
        // 판독기 로딩 · 영상 재생이 실패해도 이미 켠 카메라는 끈다
        isFailed = true
        stopStream()
        if (!isCancelled) setStatus(toFailStatus(error))
      }
    }

    void start()

    // 화면을 떠나거나 카메라를 끄면 읽기를 멈추고 카메라 불을 끈다
    return () => {
      isCancelled = true
      window.clearTimeout(timer)
      stopStream()
    }
  }, [])

  return { videoRef, status, isMirrored }
}
