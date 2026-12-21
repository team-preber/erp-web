import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm, useWatch, type Path } from 'react-hook-form'
import { useRootCategories } from '@/features/items/model/itemQueries'
import {
  PAYMENT_TERMS_OPTIONS,
  VENDOR_ADDRESS_MAX_LENGTH,
  VENDOR_CONTACT_NAME_MAX_LENGTH,
  VENDOR_EMAIL_MAX_LENGTH,
  VENDOR_ERROR_CODE,
  VENDOR_MEMO_MAX_LENGTH,
  VENDOR_NAME_MAX_LENGTH,
  VENDOR_PHONE_MAX_LENGTH,
} from '@/features/vendors/model/vendor.constants'
import type { VendorDetail, VendorWriteRequest } from '@/features/vendors/model/vendor.types'
import {
  VENDOR_FORM_DEFAULT_VALUES,
  vendorFormSchema,
  type VendorFormValues,
} from '@/features/vendors/model/vendorForm.schema'
import {
  useCreateVendor,
  useRefreshVendorLists,
  useUpdateVendor,
  useVendorDetail,
} from '@/features/vendors/model/vendorQueries'
import { isApiError } from '@/shared/api/apiError'
import { toast } from '@/shared/ui'

export type VendorFormTarget = { mode: 'create' } | { mode: 'edit'; vendorId: number }

const WRITE_ERROR_FALLBACK = '요청을 처리하지 못했습니다. 잠시 후 다시 시도하세요'

// 서버 필드 오류 이름 → 폼 칸
const SERVER_FIELD_MAP: Partial<Record<string, Path<VendorFormValues>>> = {
  name: 'name',
  categoryIds: 'categoryIds',
  contactName: 'contactName',
  phone: 'phone',
  orderEmail: 'orderEmail',
  paymentTerms: 'paymentTerms',
  address: 'address',
  memo: 'memo',
}

// 고른 순서와 상관없이 같은 선택이면 같은 값이 되게 정렬한다 (변경 여부 비교)
function sortIds(ids: number[]): number[] {
  return [...ids].sort((a, b) => a - b)
}

function toFormValues(vendor: VendorDetail): VendorFormValues {
  return {
    name: vendor.name,
    categoryIds: sortIds(vendor.categories.map((category) => category.id)),
    contactName: vendor.contactName,
    phone: vendor.phone,
    orderEmail: vendor.orderEmail,
    paymentTerms: vendor.paymentTerms ?? '',
    address: vendor.address,
    memo: vendor.memo,
  }
}

// 선택 칸은 비우면 null로 보낸다. 같은 분류가 두 번 들어가지 않게 한다
// 수정은 전체 교체라 모든 칸을 항상 보낸다
function toWriteRequest(values: VendorFormValues): VendorWriteRequest {
  return {
    name: values.name.trim(),
    categoryIds: [...new Set(values.categoryIds)],
    contactName: values.contactName.trim(),
    phone: values.phone.trim(),
    orderEmail: values.orderEmail.trim() || null,
    paymentTerms: values.paymentTerms || null,
    address: values.address.trim() || null,
    memo: values.memo.trim() || null,
  }
}

type UseVendorFormViewModelParams = {
  target: VendorFormTarget
  onClose: () => void
}

// 공급사 추가, 수정 모달
export function useVendorFormViewModel({ target, onClose }: UseVendorFormViewModelParams) {
  // 1. 훅
  const isEdit = target.mode === 'edit'
  const vendorId = isEdit ? target.vendorId : 0
  const [isDiscardOpen, setIsDiscardOpen] = useState(false)
  const rootCategories = useRootCategories()
  const detail = useVendorDetail(vendorId)
  const saved = detail.data
  const createVendor = useCreateVendor()
  const updateVendor = useUpdateVendor()
  const refreshVendorLists = useRefreshVendorLists()

  const form = useForm<VendorFormValues>({
    resolver: zodResolver(vendorFormSchema),
    defaultValues: VENDOR_FORM_DEFAULT_VALUES,
    // 수정할 공급사를 받으면 폼을 채우고 그 값을 기준(변경 여부 비교)으로 삼는다
    // 다시 받아와도 사용자가 고친 칸은 덮지 않는다
    values: saved ? toFormValues(saved) : undefined,
    resetOptions: { keepDirtyValues: true },
  })
  const { control, formState, setValue, setError } = form
  const watched = useWatch({ control })
  const values: VendorFormValues = { ...VENDOR_FORM_DEFAULT_VALUES, ...watched }

  // 2. 계산값
  const isBusy = createVendor.isPending || updateVendor.isPending
  // 받은 값이 폼에 반영된 뒤에만 입력 칸을 보여 준다 (빈 폼이 잠깐 보이지 않게)
  const isFilled = !isEdit || (saved !== undefined && formState.defaultValues?.name === saved.name)
  const isNotFound = isApiError(detail.error) && detail.error.status === 404
  const errors = formState.errors
  const shouldValidate = formState.isSubmitted

  // 담당 부품 영역: 부품 마스터 대분류
  const categoryChoices = (rootCategories.data ?? []).map((category) => ({
    id: category.id,
    label: category.name,
    isSelected: values.categoryIds.includes(category.id),
  }))

  // 수정하려던 공급사가 그사이 없어졌으면 닫고 목록을 다시 받는다
  useEffect(() => {
    if (!isNotFound) return
    toast.error('공급사를 찾을 수 없습니다. 목록을 새로 불러옵니다')
    refreshVendorLists()
    onClose()
  }, [isNotFound, refreshVendorLists, onClose])

  // 3. 동작
  const handleWriteError = (error: Error) => {
    if (!isApiError(error)) {
      toast.error(WRITE_ERROR_FALLBACK)
      return
    }
    // 고른 대분류가 그사이 없어짐 → 선택지를 새로 받는다
    if (error.code === VENDOR_ERROR_CODE.CATEGORY_NOT_FOUND) {
      setError('categoryIds', { message: error.message })
      void rootCategories.refetch()
      return
    }
    if (error.status === 403 || error.status === 404) {
      toast.error(error.message)
      if (error.status === 404) refreshVendorLists()
      onClose()
      return
    }
    const fieldErrors = error.fieldErrors.filter(({ field }) => SERVER_FIELD_MAP[field])
    fieldErrors.forEach(({ field, message }) => {
      const name = SERVER_FIELD_MAP[field]
      if (name) setError(name, { message })
    })
    if (fieldErrors.length === 0) toast.error(error.message)
  }

  const submit = form.handleSubmit((formValues) => {
    const request = toWriteRequest(formValues)
    if (target.mode === 'create') {
      createVendor.mutate(request, {
        onSuccess: (created) => {
          toast.success(`${created.name} 공급사가 등록되었습니다 (${created.code})`)
          onClose()
        },
        onError: handleWriteError,
      })
      return
    }
    updateVendor.mutate(
      { vendorId: target.vendorId, request },
      {
        onSuccess: (updated) => {
          toast.success(`${updated.name} 정보가 저장되었습니다`)
          onClose()
        },
        onError: handleWriteError,
      },
    )
  })

  // 입력 여부와 상관없이 닫기 전에 한 번 확인한다
  const requestClose = () => {
    if (isBusy) return
    setIsDiscardOpen(true)
  }

  const changeText =
    (name: 'name' | 'contactName' | 'phone' | 'orderEmail' | 'address' | 'memo') =>
    (value: string) =>
      setValue(name, value, { shouldDirty: true, shouldValidate })

  return {
    // 머리글, 상태
    title: isEdit ? '공급사 수정' : '공급사 추가',
    submitLabel: isEdit ? '저장' : '등록',
    isLoading: isEdit && detail.isPending,
    isLoadError: isEdit && detail.isError && !isNotFound,
    loadErrorMessage: isApiError(detail.error)
      ? detail.error.message
      : '공급사 정보를 불러오지 못했습니다.',
    retryLoad: () => void detail.refetch(),
    isFilled,
    isBusy,
    // 수정은 바뀐 게 있어야 저장할 수 있다
    isSubmitDisabled: isBusy || !isFilled || (isEdit && !formState.isDirty),
    submitTitle: isEdit && !formState.isDirty ? '변경된 내용이 없습니다' : undefined,

    // 공급사코드: 서버가 만든다. 수정 때는 바꿀 수 없다
    codeValue: saved?.code ?? '',
    codePlaceholder: 'VD-***',
    codeHint: isEdit ? '공급사코드는 바꿀 수 없습니다' : '등록하면 자동으로 생성됩니다',

    // 공급사명
    name: values.name,
    nameMaxLength: VENDOR_NAME_MAX_LENGTH,
    nameCounter: `${values.name.length}/${VENDOR_NAME_MAX_LENGTH}`,
    nameError: errors.name?.message ?? '',
    changeName: changeText('name'),

    // 담당 부품 영역 (여러 개)
    categoryChoices,
    isCategoryLoading: rootCategories.isPending,
    isCategoryError: rootCategories.isError,
    retryCategories: () => void rootCategories.refetch(),
    categoryError: errors.categoryIds?.message ?? '',
    categoryHint: '부품 마스터 대분류 기준',
    toggleCategory: (categoryId: number) => {
      const next = values.categoryIds.includes(categoryId)
        ? values.categoryIds.filter((id) => id !== categoryId)
        : sortIds([...values.categoryIds, categoryId])
      setValue('categoryIds', next, { shouldDirty: true, shouldValidate })
    },

    // 담당자, 연락처
    contactName: values.contactName,
    contactNameMaxLength: VENDOR_CONTACT_NAME_MAX_LENGTH,
    contactNameError: errors.contactName?.message ?? '',
    changeContactName: changeText('contactName'),
    phone: values.phone,
    phoneMaxLength: VENDOR_PHONE_MAX_LENGTH,
    phoneError: errors.phone?.message ?? '',
    changePhone: changeText('phone'),

    // 발주 수신 이메일 (선택)
    orderEmail: values.orderEmail,
    orderEmailMaxLength: VENDOR_EMAIL_MAX_LENGTH,
    orderEmailError: errors.orderEmail?.message ?? '',
    changeOrderEmail: changeText('orderEmail'),

    // 결제 조건 (선택)
    paymentTerms: values.paymentTerms,
    paymentTermsOptions: PAYMENT_TERMS_OPTIONS,
    paymentTermsError: errors.paymentTerms?.message ?? '',
    changePaymentTerms: (paymentTerms: VendorFormValues['paymentTerms']) =>
      setValue('paymentTerms', paymentTerms, { shouldDirty: true, shouldValidate }),

    // 주소 (선택)
    address: values.address,
    addressMaxLength: VENDOR_ADDRESS_MAX_LENGTH,
    addressCounter: `${values.address.length}/${VENDOR_ADDRESS_MAX_LENGTH}`,
    addressError: errors.address?.message ?? '',
    changeAddress: changeText('address'),

    // 메모 (선택)
    memo: values.memo,
    memoMaxLength: VENDOR_MEMO_MAX_LENGTH,
    memoCounter: `${values.memo.length}/${VENDOR_MEMO_MAX_LENGTH}`,
    memoError: errors.memo?.message ?? '',
    changeMemo: changeText('memo'),

    // 동작
    submit,
    requestClose,
    isDiscardOpen,
    discardTitle: isEdit ? '공급사 수정을 취소할까요?' : '공급사 추가를 취소할까요?',
    discardDescription: isEdit
      ? '변경한 내용은 저장되지 않습니다.'
      : '입력한 내용은 저장되지 않습니다.',
    keepEditing: () => setIsDiscardOpen(false),
    discardAndClose: () => {
      setIsDiscardOpen(false)
      onClose()
    },
  }
}
