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

// AU-01 로그인 오류 코드 (명세 "확정 전 안")
export const LOGIN_ERROR_CODE = {
  INVALID_CREDENTIALS: 'AUTH-INVALID_CREDENTIALS',
  ACCOUNT_INACTIVE: 'AUTH-ACCOUNT_INACTIVE',
  // TODO(지석): 소속 불일치 코드는 명세 갱신 후 추가 (결정 A)
} as const

// 로그인 실패 문구. 코드가 없거나 모르는 코드면 서버 메시지를 그대로 쓴다
export const LOGIN_ERROR_MESSAGE: Partial<Record<string, string>> = {
  [LOGIN_ERROR_CODE.INVALID_CREDENTIALS]: '사번 또는 비밀번호가 올바르지 않습니다',
  [LOGIN_ERROR_CODE.ACCOUNT_INACTIVE]: '비활성화된 계정입니다. 관리자에게 문의하세요',
}

// AU-04 비밀번호 변경 400 오류 코드
export const CHANGE_PASSWORD_ERROR_CODE = {
  INVALID_CURRENT_PASSWORD: 'AUTH-INVALID_CURRENT_PASSWORD',
  PASSWORD_POLICY_VIOLATION: 'AUTH-PASSWORD_POLICY_VIOLATION',
  PASSWORD_SAME_AS_CURRENT: 'AUTH-PASSWORD_SAME_AS_CURRENT',
} as const

type ChangePasswordErrorField = 'currentPassword' | 'newPassword'

// 비밀번호 변경 오류를 붙일 칸과 문구
export const CHANGE_PASSWORD_FIELD_ERROR: Partial<
  Record<string, { field: ChangePasswordErrorField; message: string }>
> = {
  [CHANGE_PASSWORD_ERROR_CODE.INVALID_CURRENT_PASSWORD]: {
    field: 'currentPassword',
    message: '현재 비밀번호가 일치하지 않습니다',
  },
  [CHANGE_PASSWORD_ERROR_CODE.PASSWORD_POLICY_VIOLATION]: {
    field: 'newPassword',
    message: '비밀번호 규칙을 모두 만족해야 합니다',
  },
  [CHANGE_PASSWORD_ERROR_CODE.PASSWORD_SAME_AS_CURRENT]: {
    field: 'newPassword',
    message: '현재 비밀번호와 다른 비밀번호를 입력하세요',
  },
}
