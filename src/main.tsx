import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import '@/shared/styles/reset.css'
import '@/shared/styles/tokens.css'
import '@/shared/styles/global.css'
import { AppProviders } from '@/app/providers/AppProviders'
import { startAuthSync } from '@/app/providers/authSync'
import { router } from '@/app/router/router'
import { refreshSession } from '@/shared/auth/sessionApi'
import { preloadPages } from '@/app/router/pageLoaders'

// 첫 화면이 다 뜬 뒤에 받기 시작하도록 기다리는 시간
const PRELOAD_DELAY_MS = 5000

async function enableMocking() {
  if (import.meta.env.VITE_USE_MOCK !== 'true') return
  const { worker } = await import('@/mocks/browser')
  await worker.start({
    onUnhandledFrame: 'bypass',
    // 기본값은 '/mockServiceWorker.js'라서 Pages(/erp-web/ 아래)에서는 못 찾는다
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  })
}

// 새로고침하면 메모리의 access token이 사라지므로 refresh 쿠키로 세션을 복구한다
// 실패(쿠키 없음 · 만료)하면 refreshSession이 guest로 바꾸고, RequireAuth가 로그인 화면으로 보낸다
function restoreSession() {
  refreshSession().catch(() => {})
}

enableMocking().then(() => {
  startAuthSync()
  restoreSession()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  )
  setTimeout(preloadPages, PRELOAD_DELAY_MS)
})
