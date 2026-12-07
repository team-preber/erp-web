import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import '@/shared/styles/reset.css'
import '@/shared/styles/tokens.css'
import '@/shared/styles/global.css'
import { router } from '@/app/router/router'
import { useAuthStore } from '@/shared/auth/authStore'
import { isBranchRole, ROLE, type Role } from '@/shared/auth/permissions'
import { TENANCY_TYPE, USER_STATUS } from '@/shared/auth/types'
import { AppProviders } from './app/providers/AppProviders'

// TODO(지석): AuthBootstrap 연결 후 삭제
function setDevAuth() {
  if (!import.meta.env.DEV) return
  const role: Role = ROLE.HQ_MANAGER // 메뉴 확인용으로 바꿔 가며 사용
  useAuthStore.getState().setSession('dev-token', {
    id: 0,
    employeeNo: 'DEV001',
    name: '개발자',
    position: '',
    role,
    tenancy: isBranchRole(role)
      ? { type: TENANCY_TYPE.BRANCH, id: 'BR001', name: '서울지점' }
      : { type: TENANCY_TYPE.HQ, id: 'HQ', name: '본사' },
    status: USER_STATUS.ACTIVE,
    shouldChangePassword: false,
  })
}

async function enableMocking() {
  if (import.meta.env.VITE_USE_MOCK !== 'true') return
  const { worker } = await import('@/mocks/browser')
  await worker.start({ onUnhandledFrame: 'bypass' })
}

setDevAuth()

enableMocking().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  )
})
