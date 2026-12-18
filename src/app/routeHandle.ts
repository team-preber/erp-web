import type { UIMatch } from 'react-router'
import { isBranchRole } from '@/shared/auth/permissions'
import type { Role } from '@/shared/auth/permissions'

export type RouteHandle = {
    screenId: string
    title: string
    // 지점 계정에서 쓰는 제목. 메뉴 이름(branchLabel)과 맞춘다
    branchTitle?: string
    roles?: readonly Role[]
}

// useMatches()의 handle은 unknown이라, as 대신 모양을 확인해서 좁힌다
function isRouteHandle(handle: unknown): handle is RouteHandle {
    return (
        typeof handle === 'object' &&
        handle !== null &&
        'title' in handle &&
        typeof handle.title === 'string'
    )
}

// 일치한 라우트 중 가장 안쪽 화면의 handle. 화면 라우트가 아니면 undefined
export function getRouteHandle(matches: UIMatch[]): RouteHandle | undefined {
    const handles = matches.map((match) => match.handle).filter(isRouteHandle)
    return handles.at(-1)
}

// 일치한 라우트 중 가장 안쪽 화면의 title. 지점 계정은 branchTitle이 있으면 그것. 없으면 빈 문자열
export function getRouteTitle(matches: UIMatch[], role?: Role): string {
    const handle = getRouteHandle(matches)
    if (!handle) return ''
    if (role && isBranchRole(role) && handle.branchTitle) return handle.branchTitle
    return handle.title
}

// 일치한 라우트 중 가장 안쪽 화면의 허용 역할. 지정하지 않았으면 undefined (로그인만 하면 접근 가능)
export function getRouteRoles(matches: UIMatch[]): readonly Role[] | undefined {
    return getRouteHandle(matches)?.roles
}
