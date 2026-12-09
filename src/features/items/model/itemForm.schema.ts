import { z } from 'zod'
import {
  ITEM_DESCRIPTION_MAX_LENGTH,
  ITEM_NAME_MAX_LENGTH,
  ITEM_PRICE_MAX_DIGITS,
  ITEM_SKU_MAX_LENGTH,
  ITEM_UNIT,
} from '@/features/items/model/item.constants'

export const SKU_PATTERN = /^[A-Z0-9-]+$/
export const SKU_FORMAT_MESSAGE = '영문 대문자·숫자·하이픈(-)만 입력할 수 있습니다.'

// 숫자 칸은 문자열로 받는다
const digitsOnly = /^\d+$/

// 부품코드는 사용자가 직접 입력하고, 등록 후에는 바꿀 수 없다
export const itemFormSchema = z.object({
  code: z
    .string()
    .min(1, '부품코드를 입력하세요.')
    .max(ITEM_SKU_MAX_LENGTH, `부품코드는 ${ITEM_SKU_MAX_LENGTH}자 이내로 입력하세요.`)
    .regex(SKU_PATTERN, SKU_FORMAT_MESSAGE),
  name: z
    .string()
    .trim()
    .min(1, '부품명을 입력하세요.')
    .max(ITEM_NAME_MAX_LENGTH, `부품명은 ${ITEM_NAME_MAX_LENGTH}자 이내로 입력하세요.`),
  rootCategoryId: z.string().min(1, '대분류를 선택하세요.'),
  // 중분류는 선택 사항
  subCategoryId: z.string(),
  unit: z.union([z.enum(ITEM_UNIT), z.literal('')]).refine((unit) => unit !== '', {
    error: '단위를 선택하세요.',
  }),
  defaultSafetyQuantity: z
    .string()
    .min(1, '안전재고를 입력하세요.')
    .regex(digitsOnly, '0 이상의 정수를 입력하세요.'),
  unitPrice: z
    .string()
    .min(1, '단가를 입력하세요.')
    .regex(digitsOnly, '0 이상의 정수를 입력하세요.')
    .max(ITEM_PRICE_MAX_DIGITS, `단가는 ${ITEM_PRICE_MAX_DIGITS}자리 이내로 입력하세요.`),
  description: z
    .string()
    .max(ITEM_DESCRIPTION_MAX_LENGTH, `설명은 ${ITEM_DESCRIPTION_MAX_LENGTH}자 이내로 입력하세요.`),
})

export type ItemFormValues = z.input<typeof itemFormSchema>

export const ITEM_FORM_DEFAULT_VALUES: ItemFormValues = {
  code: '',
  name: '',
  rootCategoryId: '',
  subCategoryId: '',
  unit: '',
  defaultSafetyQuantity: '',
  unitPrice: '',
  description: '',
}

// 편집 확인 다이얼로그의 바뀐 항목 이름 (부품코드는 편집할 수 없어서 뺀다)
export const ITEM_FORM_FIELD_LABEL: Record<Exclude<keyof ItemFormValues, 'code'>, string> = {
  name: '부품명',
  rootCategoryId: '대분류',
  subCategoryId: '중분류',
  unit: '단위',
  defaultSafetyQuantity: '안전재고',
  unitPrice: '단가',
  description: '설명/메모',
}
