import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import '@/shared/styles/reset.css'
import '@/shared/styles/tokens.css'
import '@/shared/styles/global.css'
import { AppLayout } from '@/app/layouts/AppLayout/AppLayout'
import { RoleGuard } from '@/app/guards/RoleGuard/RoleGuard.tsx'
import { HQ_ROLES, ROLES } from '@/shared/auth/permissions'
import { useAuthStore } from '@/shared/auth/authStore'

// 가짜로그인, role: ADMIN, HQ_MANAGER, HQ_STAFF, BRANCH_MANAGER, BRANCH_STAFF, orgName: 본사, 지점
useAuthStore.getState().setSession(
    { name: '김윤서', role: 'HQ_MANAGER', orgName: '본사' },
    'temp-token',
)

const router = createBrowserRouter([
    {
        path: '/',
        element: <AppLayout />,
        children: [
            {
                element: <RoleGuard />,   // path 없는 감싸기용 라우트
                children: [
                    { path: 'items', handle: { screenId: 'IM-01', title: '부품 목록', roles: HQ_ROLES }, element: <div>IM-01 본문</div> },
                    { path: 'users', handle: { screenId: 'US-01', title: '사용자 목록', roles: [ROLES.ADMIN] }, element: <div>US-01 본문</div> },
                    { path: '*', handle: { screenId: '404', title: '페이지 없음' }, element: <div>404</div> },
                ],
            },
        ],
    },
])

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <RouterProvider router={router} />
    </StrictMode>,
)