// 바코드 스캔 결과 소리. 소리 파일 없이 Web Audio로 짧은 음을 만든다
// 성공: 높은 '삑' 한 번 / 실패 · 경고: 낮은 '뚜뚜' 두 번 (일반 바코드 스캐너와 같은 구분)

export type ScanSound = 'success' | 'error'

const VOLUME = 0.05
// 소리 시작 · 끝을 아주 짧게 키우고 줄여 '딱' 하는 잡음을 막는다 (초)
const FADE_SECONDS = 0.005

let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  audioContext ??= new AudioContext()
  // 브라우저는 사용자가 화면을 누르거나 키를 치기 전에는 소리를 막아 둔다. 막혀 있으면 다시 켜 본다
  if (audioContext.state === 'suspended') void audioContext.resume()
  return audioContext
}

function playTone(context: AudioContext, frequency: number, startAt: number, seconds: number) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = 'square'
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0, startAt)
  gain.gain.linearRampToValueAtTime(VOLUME, startAt + FADE_SECONDS)
  gain.gain.setValueAtTime(VOLUME, startAt + seconds - FADE_SECONDS)
  gain.gain.linearRampToValueAtTime(0, startAt + seconds)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start(startAt)
  oscillator.stop(startAt + seconds)
}

export function playScanSound(sound: ScanSound) {
  const context = getAudioContext()
  if (!context) return
  const now = context.currentTime
  if (sound === 'success') {
    playTone(context, 1800, now, 0.08)
    return
  }
  playTone(context, 320, now, 0.12)
  playTone(context, 320, now + 0.18, 0.12)
}
