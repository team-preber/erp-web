import { Construction } from 'lucide-react'
import { useMatches } from 'react-router'
import { StatusMessage } from '@/app/pages/StatusMessage/StatusMessage'
import { getRouteHandle } from '@/app/routeHandle'

// 아직 구현 전인 화면 자리. 화면을 만들면 router에서 이 컴포넌트를 실제 Page로 바꾼다
export function PlaceholderPage() {
  const matches = useMatches()
  const handle = getRouteHandle(matches)

  return (
    <StatusMessage
      icon={Construction}
      code={handle?.screenId}
      title={handle?.title ?? '준비 중'}
      description="준비 중인 화면입니다."
    />
  )
}
