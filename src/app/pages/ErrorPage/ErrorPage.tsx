import { TriangleAlert } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router'
import { NotFoundPage } from '@/app/pages/NotFoundPage/NotFoundPage'
import { StatusMessage } from '@/app/pages/StatusMessage/StatusMessage'
import { isApiError } from '@/shared/api/apiError.ts'

// 화면 렌더링 중 예상하지 못한 오류가 나면 React Router 기본 화면 대신 보여준다
export function ErrorPage() {
  // 1. 훅
  const error = useRouteError()

  // 3. 핸들러
  const handleReload = () => window.location.reload()

  // 4. 조기 반환
  if ((isRouteErrorResponse(error) || isApiError(error)) && error.status === 404) {
    return <NotFoundPage />
  }

  // 5. JSX
  return (
    <StatusMessage
      icon={TriangleAlert}
      tone="danger"
      title="화면을 표시하지 못했습니다"
      description="일시적인 문제일 수 있습니다. 새로고침해도 같으면 관리자에게 알려 주세요."
      action={{ label: '새로고침', onClick: handleReload }}
    />
  )
}
