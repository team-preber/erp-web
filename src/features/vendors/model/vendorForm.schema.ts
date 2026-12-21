import { z } from 'zod'
import {
  PAYMENT_TERMS,
  VENDOR_ADDRESS_MAX_LENGTH,
  VENDOR_CONTACT_NAME_MAX_LENGTH,
  VENDOR_EMAIL_MAX_LENGTH,
  VENDOR_MEMO_MAX_LENGTH,
  VENDOR_NAME_MAX_LENGTH,
  VENDOR_PHONE_MAX_LENGTH,
} from '@/features/vendors/model/vendor.constants'

// 숫자와 하이픈만, 숫자는 1개 이상
const PHONE_PATTERN = /^[0-9-]*[0-9][0-9-]*$/

// 공급사 추가, 수정 폼. 공급사코드는 서버가 줌
// 선택 칸(이메일, 결제 조건, 주소, 메모)에서 빈 문자열은 -
export const vendorFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, '공급사명을 입력하세요.')
    .max(VENDOR_NAME_MAX_LENGTH, `공급사명은 ${VENDOR_NAME_MAX_LENGTH}자 이내로 입력하세요.`),
  categoryIds: z.array(z.number()).min(1, '담당 부품 영역을 1개 이상 선택하세요.'),
  contactName: z
    .string()
    .trim()
    .min(1, '담당자를 입력하세요.')
    .max(
      VENDOR_CONTACT_NAME_MAX_LENGTH,
      `담당자는 ${VENDOR_CONTACT_NAME_MAX_LENGTH}자 이내로 입력하세요.`,
    ),
  phone: z
    .string()
    .trim()
    .min(1, '연락처를 입력하세요.')
    .max(VENDOR_PHONE_MAX_LENGTH, `연락처는 ${VENDOR_PHONE_MAX_LENGTH}자 이내로 입력하세요.`)
    .regex(PHONE_PATTERN, '연락처는 숫자와 하이픈(-)만 입력하세요.'),
  orderEmail: z
    .string()
    .trim()
    .max(VENDOR_EMAIL_MAX_LENGTH, `이메일은 ${VENDOR_EMAIL_MAX_LENGTH}자 이내로 입력하세요.`)
    .refine(
      (value) => value === '' || z.email().safeParse(value).success,
      '이메일 형식이 올바르지 않습니다.',
    ),
  paymentTerms: z.union([z.literal(''), z.enum(PAYMENT_TERMS)]),
  address: z
    .string()
    .max(VENDOR_ADDRESS_MAX_LENGTH, `주소는 ${VENDOR_ADDRESS_MAX_LENGTH}자 이내로 입력하세요.`),
  memo: z
    .string()
    .max(VENDOR_MEMO_MAX_LENGTH, `메모는 ${VENDOR_MEMO_MAX_LENGTH}자 이내로 입력하세요.`),
})

export type VendorFormValues = z.input<typeof vendorFormSchema>

export const VENDOR_FORM_DEFAULT_VALUES: VendorFormValues = {
  name: '',
  categoryIds: [],
  contactName: '',
  phone: '',
  orderEmail: '',
  paymentTerms: '',
  address: '',
  memo: '',
}
