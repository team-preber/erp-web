import { lazy } from 'react'

export { BranchDashboardPage } from './view/BranchDashboardPage/BranchDashboardPage'

// 차트 라이브러리(recharts)가 커서 본사 대시보드를 열 때만 받는다
export const HqDashboardPage = lazy(() =>
  import('./view/HqDashboardPage/HqDashboardPage').then((module) => ({
    default: module.HqDashboardPage,
  })),
)
