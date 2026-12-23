import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm, useWatch, type Path, type PathValue } from 'react-hook-form'
import {
  ITEM_DESCRIPTION_MAX_LENGTH,
  ITEM_ERROR_CODE,
  ITEM_NAME_MAX_LENGTH,
  ITEM_PRICE_MAX_DIGITS,
  ITEM_UNIT_OPTIONS,
  itemStatusChangedText,
  type ItemUnit,
} from '@/features/items/model/item.constants'
import type {
  Category,
  CreateItemRequest,
  Item,
  UpdateItemRequest,
} from '@/features/items/model/item.types'
import {
  ITEM_FORM_DEFAULT_VALUES,
  ITEM_FORM_FIELD_LABEL,
  itemFormSchema,
  type ItemFormValues,
} from '@/features/items/model/itemForm.schema'
import {
  useChangeItemStatus,
  useChildCategories,
  useCreateItem,
  useItem,
  useRefreshItemLists,
  useRootCategories,
  useUpdateItem,
} from '@/features/items/model/itemQueries'
import { isApiError } from '@/shared/api/apiError'
import { usePermission } from '@/shared/auth/usePermission'
import { formatDateTime } from '@/shared/lib/format/date'
import { formatNumber, formatWon } from '@/shared/lib/format/number'
import { toast } from '@/shared/ui'

export type ItemFormTarget = { mode: 'create' } | { mode: 'view'; itemId: number }
type ItemFormMode = 'create' | 'view' | 'edit'
type ItemFormDialog = 'discardClose' | 'discardEdit' | 'save' | 'status' | null
type NumberField = 'safetyQuantity' | 'unitPrice'
// 편집 화면에서 바꿀 수 있는 칸 (부품코드 제외)
type FormField = keyof typeof ITEM_FORM_FIELD_LABEL

const FORM_FIELDS = Object.keys(ITEM_FORM_FIELD_LABEL).filter(
  (field): field is FormField => field in ITEM_FORM_FIELD_LABEL,
)

// 서버 필드명 → 폼 필드명 (400 필드 오류를 칸에 붙일 때)
const SERVER_FIELD_MAP: Partial<Record<string, Path<ItemFormValues>>> = {
  sku: 'code',
  name: 'name',
  categoryId: 'rootCategoryId',
  unit: 'unit',
  safetyQuantity: 'safetyQuantity',
  unitPrice: 'unitPrice',
  description: 'description',
}

const NEGATIVE_WARNING: Record<NumberField, string> = {
  safetyQuantity: '음수는 입력할 수 없습니다. 0 이상의 정수를 입력하세요.',
  unitPrice: '음수는 입력할 수 없습니다.',
}

const EMPTY_WARNINGS: Record<NumberField, string> = { safetyQuantity: '', unitPrice: '' }

function toFormValues(item: Item, rootCategories: Category[]): ItemFormValues {
  // 응답에 대분류 ID가 없다. 경로가 [대분류, 중분류]면 대분류는 이름으로 찾고, 하나뿐이면 categoryId가 대분류다
  const hasSubCategory = item.categoryPath.length > 1
  const rootCategoryId = hasSubCategory
    ? rootCategories.find((category) => category.name === item.categoryPath[0])?.id
    : item.categoryId
  return {
    code: item.sku,
    name: item.name,
    rootCategoryId: rootCategoryId === undefined ? '' : String(rootCategoryId),
    subCategoryId: hasSubCategory ? String(item.categoryId) : '',
    unit: item.unit,
    safetyQuantity: String(item.safetyQuantity),
    unitPrice: String(item.unitPrice),
    description: item.description,
  }
}

// 중분류를 고르지 않으면 대분류 ID를 보낸다
function toUpdateRequest(values: ItemFormValues, barcode: string): UpdateItemRequest {
  return {
    name: values.name.trim(),
    categoryId: Number(values.subCategoryId || values.rootCategoryId),
    // 화면에 없는 바코드도 기존 값을 그대로 보낸다
    barcode: barcode || null,
    description: values.description.trim() || null,
    // 스키마 검증을 통과한 뒤라 단위는 빈 문자열이 아니다
    unit: values.unit as ItemUnit,
    safetyQuantity: Number(values.safetyQuantity),
    unitPrice: Number(values.unitPrice),
  }
}

function toCreateRequest(values: ItemFormValues): CreateItemRequest {
  return { sku: values.code, ...toUpdateRequest(values, '') }
}

function isSameValue(field: FormField, current: ItemFormValues, saved: ItemFormValues) {
  if (field === 'name' || field === 'description')
    return current[field].trim() === saved[field].trim()
  return current[field] === saved[field]
}

type UseItemFormViewModelParams = {
  target: ItemFormTarget
  onClose: () => void
  onCreated: () => void
}

export function useItemFormViewModel({ target, onClose, onCreated }: UseItemFormViewModelParams) {
  // 1. 훅
  const canWrite = usePermission('item.write')
  const [mode, setMode] = useState<ItemFormMode>(target.mode)
  const [warnings, setWarnings] = useState(EMPTY_WARNINGS)
  const [dialog, setDialog] = useState<ItemFormDialog>(null)
  const [isNoChange, setIsNoChange] = useState(false)

  const itemId = target.mode === 'view' ? target.itemId : null
  const itemQuery = useItem(itemId)
  const item = itemQuery.data
  const rootCategories = useRootCategories()
  const createItem = useCreateItem()
  const updateItem = useUpdateItem()
  const changeStatus = useChangeItemStatus()
  const refreshItemLists = useRefreshItemLists()

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    defaultValues: ITEM_FORM_DEFAULT_VALUES,
  })
  const { control, formState, setValue, setError, clearErrors, reset, trigger, getValues } = form
  const watched = useWatch({ control })
  const values: ItemFormValues = { ...ITEM_FORM_DEFAULT_VALUES, ...watched }

  const selectedRoot = rootCategories.data?.find(
    (category) => String(category.id) === values.rootCategoryId,
  )
  const childCategories = useChildCategories(selectedRoot?.hasChildren ? selectedRoot.id : null)

  // 2. 계산값
  // 지점 사용자는 상세(view)만 볼 수 있다
  const effectiveMode: ItemFormMode = canWrite ? mode : 'view'
  const isCreate = effectiveMode === 'create'
  const isView = effectiveMode === 'view'
  const isEdit = effectiveMode === 'edit'
  const isBusy = createItem.isPending || updateItem.isPending || changeStatus.isPending
  const savedValues = item
    ? toFormValues(item, rootCategories.data ?? [])
    : ITEM_FORM_DEFAULT_VALUES
  const changedFields = isEdit
    ? FORM_FIELDS.filter((field) => !isSameValue(field, values, savedValues))
    : []
  const isDirty = isCreate
    ? Object.values(values).some((value) => value !== '') || Object.values(warnings).some(Boolean)
    : changedFields.length > 0
  const hasWarnings = Object.values(warnings).some(Boolean)
  const isNotFound = isApiError(itemQuery.error) && itemQuery.error.status === 404
  const unitLabel = values.unit || '단위'

  // 상세를 여는 사이 다른 사용자가 지운 부품이면 모달을 닫고 목록을 다시 받는다
  useEffect(() => {
    if (!isNotFound) return
    toast.error('부품을 찾을 수 없습니다')
    refreshItemLists()
    onClose()
  }, [isNotFound, refreshItemLists, onClose])

  // 3. 동작
  const setField = <K extends Path<ItemFormValues>>(
    field: K,
    value: PathValue<ItemFormValues, K>,
  ) => {
    // 첫 검증은 등록 · 수정 버튼에서, 그 뒤로는 입력할 때마다
    setValue(field, value, { shouldDirty: true, shouldValidate: formState.isSubmitted })
    setIsNoChange(false)
  }

  const backToView = () => {
    reset(savedValues)
    setWarnings(EMPTY_WARNINGS)
    setIsNoChange(false)
    setDialog(null)
    setMode('view')
  }

  const handleWriteError = (error: Error) => {
    if (!isApiError(error)) return
    if (error.code === ITEM_ERROR_CODE.SKU_DUPLICATE) {
      setError('code', { message: '이미 사용 중인 부품코드입니다.' }, { shouldFocus: true })
      return
    }
    if (error.code === ITEM_ERROR_CODE.UNIT_IN_USE) {
      setError('unit', { message: '재고나 거래 이력이 있어 단위를 바꿀 수 없습니다.' })
      return
    }
    if (error.status === 403 || error.status === 404) {
      toast.error(error.message)
      if (error.status === 404) refreshItemLists()
      onClose()
      return
    }
    // TODO(지석): apiError가 공통 규약(errors · reason)을 읽게 되면 applyServerErrors로 교체
    const fieldErrors = error.fieldErrors.filter(({ field }) => SERVER_FIELD_MAP[field])
    fieldErrors.forEach(({ field, message }) => {
      const name = SERVER_FIELD_MAP[field]
      if (name) setError(name, { message })
    })
    // 칸에 붙일 수 없는 오류는 토스트로
    if (fieldErrors.length === 0) toast.error(error.message)
  }

  const submitCreate = form.handleSubmit((formValues) => {
    if (hasWarnings) return
    createItem.mutate(toCreateRequest(formValues), {
      onSuccess: (created) => {
        toast.success(`${created.name} 부품이 등록되었습니다 (${created.sku})`)
        onCreated()
        onClose()
      },
      onError: handleWriteError,
    })
  })

  const submitEdit = form.handleSubmit(() => {
    if (hasWarnings) return
    if (changedFields.length === 0) {
      setIsNoChange(true)
      return
    }
    setDialog('save')
  })

  const requestClose = () => {
    if (isBusy) return
    if (isView || !isDirty) onClose()
    else setDialog('discardClose')
  }

  return {
    // 모드 · 상단
    isCreate,
    isView,
    isEdit,
    canWrite,
    title: { create: '부품 추가', view: '부품 상세', edit: '부품 편집' }[effectiveMode],
    statusBadge:
      !isCreate && item
        ? { isActive: item.isActive, label: item.isActive ? '활성' : '비활성' }
        : null,
    isBusy,
    requestClose,

    // 상세 조회 상태
    isDetailLoading: !isCreate && itemQuery.isPending,
    isDetailError: !isCreate && itemQuery.isError && !isNotFound,
    retryDetail: () => void itemQuery.refetch(),
    detail: item
      ? {
          sku: item.sku,
          name: item.name,
          unit: item.unit,
          rootCategoryName: item.categoryPath[0] ?? '',
          subCategoryName: item.categoryPath[1] ?? '—',
          safetyQuantityText: `${formatNumber(item.safetyQuantity)} ${item.unit}`,
          unitPriceText: `${formatWon(item.unitPrice)} / ${item.unit}`,
          description: item.description || '—',
          createdText: formatDateTime(item.createdAt),
          updatedText: formatDateTime(item.updatedAt),
        }
      : null,

    // 폼 값 · 오류
    values,
    errors: {
      code: formState.errors.code?.message ?? '',
      name: formState.errors.name?.message ?? '',
      rootCategoryId: formState.errors.rootCategoryId?.message ?? '',
      unit: formState.errors.unit?.message ?? '',
      // 방금 입력을 막은 경고(음수 · 소수점)가 있으면 그쪽을 먼저 보여준다
      safetyQuantity: warnings.safetyQuantity
        ? ''
        : (formState.errors.safetyQuantity?.message ?? ''),
      unitPrice: warnings.unitPrice ? '' : (formState.errors.unitPrice?.message ?? ''),
      description: formState.errors.description?.message ?? '',
    },
    warnings,

    // 부품코드: 등록 때만 직접 입력하고, 편집 때는 잠긴다
    isCodeLocked: !isCreate || isBusy,
    codeHint: isCreate
      ? '영문 대문자·숫자·하이픈(-) · 최대 20자 · 중복은 등록 시 확인'
      : '등록 후에는 부품코드를 수정할 수 없습니다.',
    // 입력하는 대로 대문자로 바꾸고, 서버에서 받은 중복 오류는 고치기 시작하면 지운다
    changeCode: (raw: string) => {
      clearErrors('code')
      setField('code', raw.toUpperCase())
    },
    // 형식은 포커스가 나갈 때 검사한다
    blurCode: () => {
      if (isCreate && getValues('code')) void trigger('code')
    },

    // 부품명 · 설명
    changeName: (name: string) => setField('name', name),
    nameCounter: `${values.name.length}/${ITEM_NAME_MAX_LENGTH}`,
    changeDescription: (description: string) => setField('description', description),
    descriptionCounter: `${values.description.length}/${ITEM_DESCRIPTION_MAX_LENGTH}`,

    // 분류
    rootCategoryOptions: [
      { value: '', label: '대분류 선택' },
      ...(rootCategories.data ?? []).map((category) => ({
        value: String(category.id),
        label: category.name,
      })),
    ],
    subCategoryOptions: [
      {
        value: '',
        label: !values.rootCategoryId
          ? '대분류를 먼저 선택'
          : selectedRoot?.hasChildren
            ? '중분류 선택'
            : '중분류 없음',
      },
      ...(childCategories.data ?? []).map((category) => ({
        value: String(category.id),
        label: category.name,
      })),
    ],
    isCategoryDisabled: isBusy || rootCategories.isError,
    isSubCategoryDisabled: isBusy || !selectedRoot?.hasChildren,
    categoryLoadError: rootCategories.isError ? '분류 목록을 불러오지 못했습니다' : '',
    retryCategories: () => void rootCategories.refetch(),
    subCategoryHint: (() => {
      if (!values.rootCategoryId) return '대분류 선택 후 활성화됩니다.'
      if (!selectedRoot?.hasChildren) return '중분류가 없는 분류입니다.'
      return '선택하지 않으면 대분류로 저장됩니다.'
    })(),
    changeRootCategory: (rootCategoryId: string) => {
      setField('rootCategoryId', rootCategoryId)
      setValue('subCategoryId', '')
    },
    changeSubCategory: (subCategoryId: string) => {
      setField('subCategoryId', subCategoryId)
    },

    // 단위 · 숫자
    unitOptions: [{ value: '' as const, label: '단위 선택' }, ...ITEM_UNIT_OPTIONS],
    changeUnit: (unit: ItemUnit | '') => setField('unit', unit),
    unitLabel,
    // 음수 · 소수점은 반영하지 않고 경고만 보여준다
    changeNumber: (field: NumberField, raw: string) => {
      const hasInvalidChar = /[-.]/.test(raw)
      setWarnings((prev) => ({ ...prev, [field]: hasInvalidChar ? NEGATIVE_WARNING[field] : '' }))
      if (hasInvalidChar) return
      const digits = raw.replace(/\D/g, '')
      setField(field, field === 'unitPrice' ? digits.slice(0, ITEM_PRICE_MAX_DIGITS) : digits)
    },

    // 하단 버튼
    isNoChange,
    primaryLabel: { create: '등록', view: '편집하기', edit: '수정' }[effectiveMode],
    // 대분류 목록이 와야 편집 칸을 채울 수 있다
    isPrimaryLoading:
      createItem.isPending || updateItem.isPending || (isView && rootCategories.isPending),
    submit: () => {
      if (isCreate) void submitCreate()
      else if (isView) {
        // 편집은 재조회 없이 지금 보고 있는 값으로 시작한다
        reset(savedValues)
        setMode('edit')
      } else void submitEdit()
    },
    cancelLabel: isView ? '닫기' : '취소',
    cancel: () => {
      if (isEdit) {
        if (isDirty) setDialog('discardEdit')
        else backToView()
        return
      }
      requestClose()
    },

    // 확인 다이얼로그
    dialog,
    closeDialog: () => setDialog(null),
    confirmDiscard: () => {
      if (dialog === 'discardEdit') backToView()
      else onClose()
    },
    changedFieldText: changedFields.map((field) => ITEM_FORM_FIELD_LABEL[field]).join(', '),
    confirmSave: () => {
      if (!item) return
      updateItem.mutate(
        { itemId: item.id, request: toUpdateRequest(getValues(), item.barcode) },
        {
          onSuccess: () => {
            toast.success('부품 정보가 수정되었습니다')
            setDialog(null)
            setWarnings(EMPTY_WARNINGS)
            setMode('view')
          },
          onError: (error) => {
            setDialog(null)
            handleWriteError(error)
          },
        },
      )
    },
    isSaving: updateItem.isPending,

    // 활성 상태 변경 (모달은 지금 모드 그대로 유지)
    requestStatusChange: () => setDialog('status'),
    hasStatusEditNote: isEdit && isDirty,
    isChangingStatus: changeStatus.isPending,
    confirmStatusChange: () => {
      if (!item) return
      changeStatus.mutate(
        { itemId: item.id, isActive: !item.isActive },
        {
          onSuccess: (updated) => toast.success(itemStatusChangedText(updated)),
          onSettled: () => setDialog(null),
          onError: handleWriteError,
        },
      )
    },
  }
}
