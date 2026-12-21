import { FileQuestion } from 'lucide-react'
import { StatusMessage } from '@/app/pages/StatusMessage/StatusMessage'
import { ROUTES } from '@/shared/constants/routes'

// 없는 주소와 소속 외 데이터(API 404) 모두 이 화면으로 안내한다 (CLAUDE.md 라우팅 결정)
export function NotFoundPage() {
  return (
    <StatusMessage
      icon={FileQuestion}
      code="404"
      title="페이지를 찾을 수 없습니다"
      description="주소가 바뀌었거나 볼 수 없는 데이터입니다. 메뉴에서 다시 찾아 주세요."
      action={{ label: '대시보드로 이동', to: ROUTES.dashboard }}
    />
  )
}
