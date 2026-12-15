import { z } from 'zod'
import {
  HQ_TENANCY,
  USER_EMPLOYEE_NO_MAX_LENGTH,
  USER_NAME_MAX_LENGTH,
} from '@/features/users/model/user.constants.ts'
import { isBranchRole, ROLE, type Role } from '@/shared/auth/permissions.ts'
import type {
  CreateUserRequest,
  UpdateUserRequest,
  User,
} from '@/features/users/model/user.types.ts'
import { TENANCY_TYPE } from '@/shared/auth/types.ts'

const EMPLOYEE_NO_PATTERN = /^[A-Za-z0-9]+$/

/** 본사 소속이면 관리자 · 본사 권한만, 지점 소속이면 지점 권한만 */
export function isRoleAllowed(role: Role, tenancyId: string): boolean {
  if (!tenancyId) return false
  return tenancyId === HQ_TENANCY.id ? !isBranchRole(role) : isBranchRole(role)
}

export const userFormSchema = z
  .object({
    employeeNo: z
      .string()
      .trim()
      .min(1, '사번을 입력하세요')
      .max(USER_EMPLOYEE_NO_MAX_LENGTH, `사번은 ${USER_EMPLOYEE_NO_MAX_LENGTH}자 이내로 입력하세요`)
      .regex(EMPLOYEE_NO_PATTERN, '영문과 숫자만 입력할 수 있습니다'),
    name: z
      .string()
      .trim()
      .min(1, '이름을 입력하세요')
      .max(USER_NAME_MAX_LENGTH, `이름은 ${USER_NAME_MAX_LENGTH}자 이내로 입력하세요`),
    // 본사는 HQ_TENANCY.id, 지점은 지점 코드
    tenancyId: z.string().min(1, '소속을 선택하세요'),
    role: z.union([z.enum(ROLE), z.literal('')]).refine((role) => role.length > 0, {
      error: '권한을 선택하세요',
    }),
    // '' = 선택안함
    position: z.string(),
  })
  .refine((values) => values.role === '' || isRoleAllowed(values.role, values.tenancyId), {
    error: '소속과 맞지 않는 권한입니다',
    path: ['role'],
  })

export type UserFormValues = z.infer<typeof userFormSchema>

export const USER_FORM_DEFAULT_VALUES: UserFormValues = {
  employeeNo: '',
  name: '',
  tenancyId: '',
  role: '',
  position: '',
}

export function toUserFormValues(user: User): UserFormValues {
  return {
    employeeNo: user.employeeNo,
    name: user.name,
    tenancyId: user.tenancy.id,
    role: user.role,
    position: user.position,
  }
}

export function isUserFormField(field: string): field is keyof UserFormValues {
  return field in USER_FORM_DEFAULT_VALUES
}

/** 폼 값 → M2 요청. 수정 요청에 사번만 더한다 */
export function toCreateUserRequest(values: UserFormValues): CreateUserRequest | null {
  const request = toUpdateUserRequest(values)
  if (!request) return null
  return { ...request, employeeNo: values.employeeNo.toUpperCase() }
}

/** 폼 값 → M4 요청. 사번은 바꿀 수 없어서 넣지 않는다 */
export function toUpdateUserRequest(values: UserFormValues): UpdateUserRequest | null {
  if (values.role === '') return null
  return {
    name: values.name,
    role: values.role,
    tenancyType: values.tenancyId === HQ_TENANCY.id ? TENANCY_TYPE.HQ : TENANCY_TYPE.BRANCH,
    tenancyId: values.tenancyId,
    position: values.position || null,
  }
}
