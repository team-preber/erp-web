import { z } from 'zod'
import {
  WAREHOUSE_ADDRESS_MAX_LENGTH,
  WAREHOUSE_NAME_MAX_LENGTH,
  WAREHOUSE_TYPE,
} from '@/features/warehouses/model/warehouse.constants'

// 소속 권역 검사에 필요한 두 칸. 창고명 등 다른 칸에 오류가 있어도 이 검사는 함께 돌게 한다
const typeAndSupplySchema = z.object({
  type: z.enum(WAREHOUSE_TYPE),
  supplyWarehouseId: z.string(),
})

// 창고 추가 · 수정 폼. 창고코드는 서버가 만들어 폼 값에 없다. 소속 권역은 선택 칸이라 빈 문자열이 '선택 안 함'
export const warehouseFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, '창고명을 입력하세요.')
      .max(WAREHOUSE_NAME_MAX_LENGTH, `창고명은 ${WAREHOUSE_NAME_MAX_LENGTH}자 이내로 입력하세요.`),
    type: z.enum(WAREHOUSE_TYPE),
    supplyWarehouseId: z.string(),
    address: z
      .string()
      .max(
        WAREHOUSE_ADDRESS_MAX_LENGTH,
        `주소는 ${WAREHOUSE_ADDRESS_MAX_LENGTH}자 이내로 입력하세요.`,
      ),
  })
  // 지점은 소속 권역 창고 필수
  .refine((values) => values.type === WAREHOUSE_TYPE.HQ || values.supplyWarehouseId !== '', {
    path: ['supplyWarehouseId'],
    error: '소속 권역 창고를 선택하세요.',
    when: (payload) => typeAndSupplySchema.safeParse(payload.value).success,
  })

export type WarehouseFormValues = z.input<typeof warehouseFormSchema>

// 창고 추가 모달은 초기값은 지점
export const WAREHOUSE_FORM_DEFAULT_VALUES: WarehouseFormValues = {
  name: '',
  type: WAREHOUSE_TYPE.BRANCH,
  supplyWarehouseId: '',
  address: '',
}
