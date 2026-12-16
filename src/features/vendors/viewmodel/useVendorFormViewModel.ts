import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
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
import type { VendorWriteRequest } from '@/features/vendors/model/vendor.types'
import {
  VENDOR_FORM_DEFAULT_VALUES,
  vendorFormSchema,
  type VendorFormValues,
} from '@/features/vendors/model/vendorForm.schema'
import { useCreateVendor } from '@/features/vendors/model/vendorQueries'
import { isApiError } from '@/shared/api/apiError'
import { toast } from '@/shared/ui'

export type VendorFormTarget = { mode: 'create' }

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

// 선택 칸은 비우면 null로 보낸다. 같은 분류가 두 번 들어가지 않게 한다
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

// 공급사 추가 모달
export function useVendorFormViewModel({ onClose }: UseVendorFormViewModelParams) {
  // 1. 훅
  const [isDiscardOpen, setIsDiscardOpen] = useState(false)
  const rootCategories = useRootCategories()
  const createVendor = useCreateVendor()

  const form = useForm<VendorFormValues>({
    resolver: zodResolver(vendorFormSchema),
    defaultValues: VENDOR_FORM_DEFAULT_VALUES,
  })
  const { control, formState, setValue, setError } = form
  const watched = useWatch({ control })
  const values: VendorFormValues = { ...VENDOR_FORM_DEFAULT_VALUES, ...watched }

  // 2. 계산값
  const isBusy = createVendor.isPending
  const errors = formState.errors
  const shouldValidate = formState.isSubmitted

  // 담당 부품 영역: 부품 마스터 대분류
  const categoryChoices = (rootCategories.data ?? []).map((category) => ({
    id: category.id,
    label: category.name,
    isSelected: values.categoryIds.includes(category.id),
  }))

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
    if (error.status === 403) {
      toast.error(error.message)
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
    createVendor.mutate(toWriteRequest(formValues), {
      onSuccess: (created) => {
        toast.success(`${created.name} 공급사가 등록되었습니다 (${created.code})`)
        onClose()
      },
      onError: handleWriteError,
    })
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
    title: '공급사 추가',
    submitLabel: '등록',
    isBusy,

    // 공급사코드: 서버가 만든다
    codeValue: '',
    codePlaceholder: 'VD-***',
    codeHint: '등록하면 자동으로 생성됩니다',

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
        : [...values.categoryIds, categoryId]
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
    discardTitle: '공급사 추가를 취소할까요?',
    discardDescription: '입력한 내용은 저장되지 않습니다.',
    keepEditing: () => setIsDiscardOpen(false),
    discardAndClose: () => {
      setIsDiscardOpen(false)
      onClose()
    },
  }
}
