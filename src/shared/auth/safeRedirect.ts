/** 외부 주소로 보내는 오픈 리다이렉트를 막는다. 앱 내부 경로만 허용하고, 아니면 '/' */
export function getSafeRedirect(redirect: string | null): string {
  if (!redirect || !redirect.startsWith('/') || redirect.startsWith('//')) return '/'
  return redirect
}
