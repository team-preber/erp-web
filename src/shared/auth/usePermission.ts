import { can, type Permission } from '@/shared/auth/permissions.ts'
import { useAuthStore } from '@/shared/auth/authStore.ts'

/** 현재 로그인 사용자가 해당 권한을 가졌는지 판단한다 */
export function usePermission(permisson: Permission): boolean {
  const role = useAuthStore((state) => state.user?.role)
  return role !== undefined && can(role, permisson)
}

/** 활용 예시 const canApproveSo = usePermission('so.approve') */
