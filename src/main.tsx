import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/shared/styles/reset.css'
import '@/shared/styles/tokens.css'
import '@/shared/styles/global.css'

async function enableMocking() {
    if (import.meta.env.VITE_USE_MOCK !== 'true') return
    const { worker } = await import('@/mocks/browser')
    await worker.start({ onUnhandledFrame: 'bypass' })
}

enableMocking().then(() => {
    createRoot(document.getElementById('root')!).render(
        <StrictMode>
            <div>HYUNDAI PartsEver</div>
        </StrictMode>,
    )
})