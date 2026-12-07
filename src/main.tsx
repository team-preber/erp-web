import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import '@/shared/styles/reset.css'
import '@/shared/styles/tokens.css'
import '@/shared/styles/global.css'
import { AppProviders } from '@/app/providers/AppProviders'
import { router } from '@/app/router/router'
import { refreshSession } from '@/shared/auth/sessionApi'

async function enableMocking() {
  if (import.meta.env.VITE_USE_MOCK !== 'true') return
  const { worker } = await import('@/mocks/browser')
  await worker.start({ onUnhandledFrame: 'bypass' })
}

// 새로고침하면 메모리의 access token이 사라지므로 refresh 쿠키로 세션을 복구한다
// 실패(쿠키 없음 · 만료)하면 refreshSession이 guest로 바꾸고, RequireAuth가 로그인 화면으로 보낸다
function restoreSession() {
  refreshSession().catch(() => {})
}

enableMocking().then(() => {
  restoreSession()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  )
})

/*
 await fetch('/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ affiliation: 'HQ', employeeNo: 'HQ001', password: 'test1234' }),
}).then((r) => r.json())
* 콘솔 직접 로그인 */
