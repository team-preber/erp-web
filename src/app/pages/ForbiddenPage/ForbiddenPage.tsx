import { ShieldAlert } from 'lucide-react'
import { StatusMessage } from '@/app/pages/StatusMessage/StatusMessage'
import { ROUTES } from '@/shared/constants/routes'

// RoleGuard가 URL은 그대로 두고 본문 자리에만 띄우는 화면 (ER-403)
export function ForbiddenPage() {
  return (
    <StatusMessage
      icon={ShieldAlert}
      tone="danger"
      code="ER-403"
      title="이 화면을 볼 수 있는 권한이 없습니다"
      description="현재 계정의 역할로는 접근할 수 없는 화면입니다. 권한이 필요하면 시스템 관리자에게 요청하세요."
      action={{ label: '대시보드로 이동', to: ROUTES.dashboard }}
    />
  )
}
