import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm, useWatch, type Path } from 'react-hook-form'
import {
  WAREHOUSE_ADDRESS_MAX_LENGTH,
  WAREHOUSE_SUPPLY_ERROR_CODES,
  WAREHOUSE_NAME_MAX_LENGTH,
  WAREHOUSE_TYPE,
  type WarehouseType,
} from '@/features/warehouses/model/warehouse.constants'
import type {
  WarehouseDetail,
  WarehouseCreateRequest,
  WarehouseUpdateRequest,
} from '@/features/warehouses/model/warehouse.types'
import {
  WAREHOUSE_FORM_DEFAULT_VALUES,
  warehouseFormSchema,
  type WarehouseFormValues,
} from '@/features/warehouses/model/warehouseForm.schema'
import {
  useActiveHqs,
  useCreateWarehouse,
  useRefreshWarehouseLists,
  useUpdateWarehouse,
  useWarehouse,
} from '@/features/warehouses/model/warehouseQueries'
import { isApiError } from '@/shared/api/apiError'
import { toast } from '@/shared/ui'

export type WarehouseFormTarget = { mode: 'create' } | { mode: 'edit'; warehouseId: number }

const WRITE_ERROR_FALLBACK = '요청을 처리하지 못했습니다. 잠시 후 다시 시도하세요'

// 서버 필드 오류 이름 → 폼 칸
const SERVER_FIELD_MAP: Partial<Record<string, Path<WarehouseFormValues>>> = {
  name: 'name',
  type: 'type',
  supplyWarehouseId: 'supplyWarehouseId',
  address: 'address',
}

export const WAREHOUSE_TYPE_CHOICES = [
  { value: WAREHOUSE_TYPE.HQ, label: '권역 창고', description: '소속 권역 없음' },
  { value: WAREHOUSE_TYPE.BRANCH, label: '지점', description: '소속 권역 창고 필수' },
] as const

function toFormValues(warehouse: WarehouseDetail): WarehouseFormValues {
  return {
    name: warehouse.name,
    type: warehouse.type,
    supplyWarehouseId:
      warehouse.supplyWarehouseId === null ? '' : String(warehouse.supplyWarehouseId),
    address: warehouse.address,
  }
}

// 권역은 소속 권역을 null로 보낸다. 주소는 비우면 null (PUT 전체 교체라 항상 보냄)
function toUpdateRequest(values: WarehouseFormValues): WarehouseUpdateRequest {
  const isHq = values.type === WAREHOUSE_TYPE.HQ
  return {
    name: values.name.trim(),
    supplyWarehouseId: isHq ? null : Number(values.supplyWarehouseId),
    address: values.address.trim() || null,
  }
}

// 등록만 유형을 보낸다 (수정에서는 바꿀 수 없음)
function toCreateRequest(values: WarehouseFormValues): WarehouseCreateRequest {
  return { ...toUpdateRequest(values), type: values.type }
}

type UseWarehouseFormViewModelParams = {
  target: WarehouseFormTarget
  onClose: () => void
}

// 창고 추가,수정 모달
export function useWarehouseFormViewModel({ target, onClose }: UseWarehouseFormViewModelParams) {
  // 1. 훅
  const isEdit = target.mode === 'edit'
  const warehouseId = isEdit ? target.warehouseId : null
  const [isDiscardOpen, setIsDiscardOpen] = useState(false)

  const detail = useWarehouse(warehouseId)
  const saved = detail.data
  const activeHqs = useActiveHqs(true)
  const createWarehouse = useCreateWarehouse()
  const updateWarehouse = useUpdateWarehouse()
  const refreshWarehouseLists = useRefreshWarehouseLists()

  const form = useForm<WarehouseFormValues>({
    resolver: zodResolver(warehouseFormSchema),
    defaultValues: WAREHOUSE_FORM_DEFAULT_VALUES,
    // 수정할 창고를 받으면 폼을 채우고 그 값을 기준(변경 여부 비교)으로 삼는다
    // 다시 받아와도 사용자가 고친 칸은 덮지 않는다
    values: saved ? toFormValues(saved) : undefined,
    resetOptions: { keepDirtyValues: true },
  })
  const { control, formState, setValue, setError, clearErrors } = form
  const watched = useWatch({ control })
  const values: WarehouseFormValues = { ...WAREHOUSE_FORM_DEFAULT_VALUES, ...watched }

  // 2. 계산값
  const isBusy = createWarehouse.isPending || updateWarehouse.isPending
  const isHq = values.type === WAREHOUSE_TYPE.HQ
  // 받은 값이 폼에 반영된 뒤에만 입력 칸을 보여 준다 (빈 폼이 잠깐 보이지 않게)
  const isFilled = !isEdit || (saved !== undefined && formState.defaultValues?.name === saved.name)
  const isNotFound = isApiError(detail.error) && detail.error.status === 404
  const errors = formState.errors

  // 소속 권역 선택지: 활성 권역 (수정 중인 창고 자신은 뺀다)
  const hqOptions = (activeHqs.data ?? [])
    .filter((hq) => hq.id !== warehouseId)
    .map((hq) => ({ value: String(hq.id), label: `${hq.name} (${hq.code})` }))
  // 저장된 소속 권역이 그사이 비활성이 됐으면 선택지에 없어 빈칸이 되므로, 표시만 해 둔다 (저장 시 서버가 409로 막는다)
  const savedSupplyId = saved?.supplyWarehouseId ?? null
  const isSavedSupplyMissing =
    savedSupplyId !== null &&
    activeHqs.data !== undefined &&
    !hqOptions.some((option) => option.value === String(savedSupplyId))
  const supplyOptions = [
    { value: '', label: isHq ? '권역 창고는 소속 권역이 없습니다' : '권역 창고 선택' },
    ...hqOptions,
    ...(isSavedSupplyMissing && saved
      ? [
          {
            value: String(savedSupplyId),
            label: `${saved.supplyWarehouseName} (${saved.supplyWarehouseCode}) · 비활성`,
          },
        ]
      : []),
  ]

  // 수정하려던 창고가 그사이 없어졌으면 닫고 목록을 다시 받는다
  useEffect(() => {
    if (!isNotFound) return
    toast.error('창고를 찾을 수 없습니다. 목록을 새로 불러옵니다')
    refreshWarehouseLists()
    onClose()
  }, [isNotFound, refreshWarehouseLists, onClose])

  // 3. 동작
  const handleWriteError = (error: Error) => {
    if (!isApiError(error)) {
      toast.error(WRITE_ERROR_FALLBACK)
      return
    }
    // 소속 권역이 없거나 비활성이 됨 → 선택지를 새로 받는다
    if (WAREHOUSE_SUPPLY_ERROR_CODES.includes(error.code)) {
      setError('supplyWarehouseId', { message: error.message }, { shouldFocus: true })
      void activeHqs.refetch()
      return
    }
    if (error.status === 403 || error.status === 404) {
      toast.error(error.message)
      if (error.status === 404) refreshWarehouseLists()
      onClose()
      return
    }
    // TODO(지석): apiError가 공통 규약(errors · reason)을 읽게 되면 필드 오류 이름을 다시 확인
    const fieldErrors = error.fieldErrors.filter(({ field }) => SERVER_FIELD_MAP[field])
    fieldErrors.forEach(({ field, message }) => {
      const name = SERVER_FIELD_MAP[field]
      if (name) setError(name, { message })
    })
    if (fieldErrors.length === 0) toast.error(error.message)
  }

  const submit = form.handleSubmit((formValues) => {
    if (target.mode === 'create') {
      createWarehouse.mutate(toCreateRequest(formValues), {
        onSuccess: (created) => {
          toast.success(`${created.name} 창고가 등록되었습니다 (${created.code})`)
          onClose()
        },
        onError: handleWriteError,
      })
      return
    }
    updateWarehouse.mutate(
      { warehouseId: target.warehouseId, request: toUpdateRequest(formValues) },
      {
        onSuccess: () => {
          toast.success('창고 정보가 수정되었습니다')
          onClose()
        },
        onError: handleWriteError,
      },
    )
  })

  const requestClose = () => {
    if (isBusy) return
    if (formState.isDirty) setIsDiscardOpen(true)
    else onClose()
  }

  return {
    // 머리글 · 상태
    title: isEdit ? '창고 수정' : '창고 추가',
    submitLabel: isEdit ? '저장' : '등록',
    isLoading: isEdit && detail.isPending,
    isLoadError: isEdit && detail.isError && !isNotFound,
    loadErrorMessage: isApiError(detail.error)
      ? detail.error.message
      : '창고 정보를 불러오지 못했습니다.',
    retryLoad: () => void detail.refetch(),
    isFilled,
    isBusy,
    // 수정은 바뀐 게 있어야 저장할 수 있다
    isSubmitDisabled: isBusy || !isFilled || (isEdit && !formState.isDirty),
    submitTitle: isEdit && !formState.isDirty ? '변경된 내용이 없습니다' : undefined,

    // 창고코드: 서버가 유형에 맞게 만든다. 수정 때는 바꿀 수 없다
    codeValue: saved?.code ?? '',
    codePlaceholder: isHq ? 'WH-HQ-***' : 'WH-BR-***',
    codeHint: isEdit ? '창고코드는 바꿀 수 없습니다' : '등록하면 유형에 맞게 자동으로 생성됩니다',

    // 창고명
    name: values.name,
    nameMaxLength: WAREHOUSE_NAME_MAX_LENGTH,
    nameCounter: `${values.name.length}/${WAREHOUSE_NAME_MAX_LENGTH}`,
    nameError: errors.name?.message ?? '',
    changeName: (name: string) =>
      setValue('name', name, { shouldDirty: true, shouldValidate: formState.isSubmitted }),

    // 유형
    type: values.type,
    typeChoices: WAREHOUSE_TYPE_CHOICES,
    typeError: errors.type?.message ?? '',
    // 권역 ↔ 지점 승격 · 강등은 없다. 수정 때는 유형을 잠근다
    isTypeLocked: isEdit,
    typeHint: isEdit ? '창고 유형은 등록 후 바꿀 수 없습니다' : '',
    // 권역으로 바꾸면 소속 권역은 비운다
    changeType: (type: WarehouseType) => {
      if (isEdit) return
      setValue('type', type, { shouldDirty: true })
      clearErrors('type')
      if (type === WAREHOUSE_TYPE.HQ) {
        setValue('supplyWarehouseId', '', { shouldDirty: true })
        clearErrors('supplyWarehouseId')
      }
    },

    // 소속 권역 창고 (지점만)
    supplyWarehouseId: isHq ? '' : values.supplyWarehouseId,
    supplyOptions,
    isSupplyDisabled: isHq || activeHqs.isError,
    isSupplyRequired: !isHq,
    supplyError: errors.supplyWarehouseId?.message ?? '',
    supplyHint: isHq
      ? '유형을 지점으로 바꾸면 선택할 수 있습니다'
      : activeHqs.isError
        ? '권역 창고 목록을 불러오지 못했습니다'
        : '지점에 부품을 보내는 권역 창고',
    changeSupplyWarehouse: (supplyWarehouseId: string) => {
      setValue('supplyWarehouseId', supplyWarehouseId, {
        shouldDirty: true,
        shouldValidate: formState.isSubmitted,
      })
    },

    // 주소 (선택)
    address: values.address,
    addressMaxLength: WAREHOUSE_ADDRESS_MAX_LENGTH,
    addressCounter: `${values.address.length}/${WAREHOUSE_ADDRESS_MAX_LENGTH}`,
    addressError: errors.address?.message ?? '',
    changeAddress: (address: string) =>
      setValue('address', address, { shouldDirty: true, shouldValidate: formState.isSubmitted }),

    // 동작
    submit,
    requestClose,
    isDiscardOpen,
    keepEditing: () => setIsDiscardOpen(false),
    discardAndClose: () => {
      setIsDiscardOpen(false)
      onClose()
    },
  }
}
