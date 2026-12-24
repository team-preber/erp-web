import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

// 실서버 주소, 계정은 e2e/.env에 적어 두면 읽는다 (커밋 안 함, 형식은 e2e/.env.example)
if (existsSync('e2e/.env')) process.loadEnvFile('e2e/.env')

// E2E_BASE_URL이 없으면 목 모드 개발 서버(5173)로 테스트한다 (백엔드 불필요)
// 이미 npm run dev를 켜 두었으면 그 서버를 쓰고, 없으면 새로 띄운다
// (Vite는 같은 프로젝트에 개발 서버를 하나만 허용한다)
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5173'
const usesMockServer = !process.env.E2E_BASE_URL

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // CI에서 test.only가 남아 있으면 실패
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    // 실패한 테스트만 단계별 화면, 네트워크 기록을 남긴다 (결함 등록 증거)
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    // 역할별로 한 번 로그인해서 로그인 상태를 e2e/.auth에 저장
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      dependencies: ['setup'],
    },
  ],
  webServer: usesMockServer
    ? {
        command: 'npm run dev -- --port 5173 --strictPort',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
      }
    : undefined,
})
