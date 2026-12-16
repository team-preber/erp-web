import { z } from 'zod'
import {
  HQ_TENANCY,
  USER_EMPLOYEE_NO_MAX_LENGTH,
  USER_ERROR_CODE,
  USER_NAME_MAX_LENGTH,
} from '@/features/users/model/user.constants.ts'
import type { ApiError } from '@/shared/api/apiError.ts'
import { isBranchRole, ROLE, type Role } from '@/shared/auth/permissions.ts'
import type {
  CreateUserRequest,
  UpdateUserRequest,
  User,
} from '@/features/users/model/user.types.ts'

// 서버는 대문자 · 숫자만 받는다. 입력은 소문자도 허용하고 보낼 때 대문자로 바꾼다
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
    // 소속 선택 값. '' = 안 고름, HQ_TENANCY.id = 본사, 그 외 = 지점 창고 ID 문자열
    tenancyId: z.string().min(1, '소속을 선택하세요'),
    role: z.union([z.enum(ROLE), z.literal('')]).refine((role) => role.length > 0, {
      error: '권한을 선택하세요',
    }),
    // '' = 선택 안 함
    position: z.string(),
  })
  .refine((values) => values.role === '' || isRoleAllowed(values.role, values.tenancyId), {
    error: '소속과 맞지 않는 권한입니다',
    path: ['role'],
  })

export type UserFormValues = z.infer<typeof userFormSchema>

// react-hook-form의 formState.dirtyFields. 처음 값과 달라진 칸만 true
export type UserFormDirtyFields = Partial<Record<keyof UserFormValues, boolean>>

export const USER_FORM_DEFAULT_VALUES: UserFormValues = {
  employeeNo: '',
  name: '',
  tenancyId: '',
  role: '',
  position: '',
}

// ── 소속 변환. 폼 값(문자열) ↔ 서버 warehouseId는 이 두 함수에서만 바꾼다 ──

/** 서버 → 폼. 본사(null)는 HQ_TENANCY.id, 지점은 창고 ID 문자열 */
function toTenancyValue(warehouseId: number | null): string {
  return warehouseId === null ? HQ_TENANCY.id : String(warehouseId)
}

/** 폼 → 서버. 본사 · 안 고름은 undefined (본사 역할은 warehouseId를 보내지 않는다) */
function toWarehouseId(tenancyId: string): number | undefined {
  if (tenancyId === '' || tenancyId === HQ_TENANCY.id) return undefined
  return Number(tenancyId)
}

export function toUserFormValues(user: User): UserFormValues {
  return {
    employeeNo: user.employeeNo,
    name: user.name,
    tenancyId: toTenancyValue(user.tenancy.warehouseId),
    role: user.role,
    position: user.position,
  }
}

/** 폼 값 → US-04 요청. 소속 구분은 서버가 role로 정한다 */
export function toCreateUserRequest(values: UserFormValues): CreateUserRequest | null {
  if (values.role === '') return null
  return {
    employeeNumber: values.employeeNo.toUpperCase(),
    name: values.name,
    role: values.role,
    warehouseId: toWarehouseId(values.tenancyId),
    position: values.position || undefined,
  }
}

/** 폼 값 → US-07 요청. 서버는 보낸 필드만 바꾸므로 바뀐 칸만 담는다. 사번은 바꿀 수 없다 */
export function toUpdateUserRequest(
  values: UserFormValues,
  dirtyFields: UserFormDirtyFields,
): UpdateUserRequest | null {
  if (values.role === '') return null
  const request: UpdateUserRequest = {}
  if (dirtyFields.name) request.name = values.name
  if (dirtyFields.role) request.role = values.role
  // '' = 직급 지우기
  if (dirtyFields.position) request.position = values.position
  // 지점으로 옮길 때만 보낸다. 본사로 옮기면 권한도 본사 권한으로 바뀌어 서버가 소속을 본사로 정한다
  const warehouseId = toWarehouseId(values.tenancyId)
  if (dirtyFields.tenancyId && warehouseId !== undefined) request.warehouseId = warehouseId
  return request
}

// ── 서버 검증 오류(400 errors[].field)의 요청 필드명 → 폼 칸 이름 ──

const FORM_FIELD_BY_SERVER_FIELD = new Map<string, keyof UserFormValues>([
  ['employeeNumber', 'employeeNo'],
  ['name', 'name'],
  ['role', 'role'],
  ['warehouseId', 'tenancyId'],
  ['position', 'position'],
])

/** 폼에 없는 필드면 undefined → 화면은 폼 아래 한 줄 오류로 보여 준다 */
function toUserFormField(serverField: string): keyof UserFormValues | undefined {
  return FORM_FIELD_BY_SERVER_FIELD.get(serverField)
}

// errors 없이 코드만 오지만 칸 하나를 가리키는 오류
const FORM_FIELD_BY_ERROR_CODE = new Map<string, keyof UserFormValues>([
  [USER_ERROR_CODE.DUPLICATE_EMPLOYEE_NUMBER, 'employeeNo'],
  [USER_ERROR_CODE.ROLE_TENANCY_MISMATCH, 'role'],
  [USER_ERROR_CODE.INVALID_TENANCY, 'tenancyId'],
])

export type UserFormError = {
  field: keyof UserFormValues
  message: string
}

/** 서버 오류 → 폼 칸 오류. 칸에 붙일 수 없는 오류면 빈 배열 (화면은 폼 아래 한 줄로 보여 준다) */
export function toUserFormErrors(error: ApiError): UserFormError[] {
  const fieldByCode = FORM_FIELD_BY_ERROR_CODE.get(error.code)
  if (fieldByCode) return [{ field: fieldByCode, message: error.message }]
  return error.fieldErrors.flatMap(({ field, message }) => {
    const formField = toUserFormField(field)
    return formField ? [{ field: formField, message }] : []
  })
}
