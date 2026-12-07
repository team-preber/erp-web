import type { UIMatch } from 'react-router'
import type { Role } from '@/shared/auth/permissions'

export type RouteHandle = {
    screenId: string
    title: string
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

// 일치한 라우트 중 가장 안쪽 화면의 title. 없으면 빈 문자열
export function getRouteTitle(matches: UIMatch[]): string {
    return getRouteHandle(matches)?.title ?? ''
}

// 일치한 라우트 중 가장 안쪽 화면의 허용 역할. 지정하지 않았으면 undefined (로그인만 하면 접근 가능)
export function getRouteRoles(matches: UIMatch[]): readonly Role[] | undefined {
    return getRouteHandle(matches)?.roles
}
