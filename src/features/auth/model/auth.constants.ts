// 관리자 / 본사 / 지점 순서 (AFFILIATION 정의 순서)
import { type Affiliation, AFFILIATION, AFFILIATION_LABEL } from '@/shared/auth/permissions.ts'

export const AFFILIATION_OPTIONS = Object.values(AFFILIATION).map((value) => ({
  value,
  label: AFFILIATION_LABEL[value],
}))

// AU-01 소속별 안내 문구
export const AFFILIATION_GUIDE: Record<Affiliation, string> = {
  ADMIN: '시스템 관리자 계정으로 로그인합니다',
  HQ: '본사 계정으로 로그인합니다',
  BRANCH: '지점 계정으로 로그인합니다',
}
