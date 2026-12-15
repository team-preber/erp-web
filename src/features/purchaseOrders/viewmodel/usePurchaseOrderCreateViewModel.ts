import { zodResolver } from '@hookform/resolvers/zod'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { useBlocker, useNavigate } from 'react-router'
import {
  PURCHASE_ORDER_ETA_MAX_DAYS,
  PURCHASE_ORDER_LINE_MAX,
  PURCHASE_ORDER_MEMO_MAX_LENGTH,
} from '@/features/purchaseOrders/model/purchaseOrder.constants'
import type {
  PurchaseOrderItemOption,
  PurchaseOrderSummary,
} from '@/features/purchaseOrders/model/purchaseOrder.types'
import {
  PURCHASE_ORDER_CREATE_FORM_DEFAULT_VALUES,
  purchaseOrderCreateFormSchema,
  type PurchaseOrderCreateFormValues,
  type PurchaseOrderCreateLine,
} from '@/features/purchaseOrders/model/purchaseOrderCreateForm.schema'
import { useCreatePurchaseOrder } from '@/features/purchaseOrders/model/purchaseOrderQueries'
import type { PurchaseOrderPickerMode } from '@/features/purchaseOrders/viewmodel/usePurchaseOrderItemPickerViewModel'
import { useVendorOptions } from '@/features/vendors/model/vendorQueries'
import { WAREHOUSE_TYPE } from '@/features/warehouses/model/warehouse.constants'
import { useAllWarehouses } from '@/features/warehouses/model/warehouseQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { ROUTES } from '@/shared/constants/routes'
import { formatNumber, formatWon } from '@/shared/lib/format/number'

export type PurchaseOrderCreateRow = {
  key: string
  itemName: string
  itemSku: string
  unit: string
  quantity: string
  unitPrice: string
  stockText: string
  safetyText: string
  isStockShort: boolean
  afterText: string
  afterNote: string
  // 구매 후에도 안전재고 미만이면 주황, 회복이나 충분이면 초록
  isAfterShort: boolean
  amountText: string
  quantityError: string
  unitPriceError: string
}

type PickerTarget = { mode: PurchaseOrderPickerMode; index: number | null }

const DATE_FORMAT = 'YYYY-MM-DD'
const SUBMIT_ERROR_FALLBACK = '구매 주문을 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.'
// 서버 필드 오류를 폼 칸에 붙인다
const SERVER_FIELD_MAP: Record<string, 'warehouseId' | 'vendorId' | 'expectedArrivalDate'> = {
  warehouseId: 'warehouseId',
  vendorId: 'vendorId',
  expectedArrivalDate: 'expectedArrivalDate',
}

function toLine(option: PurchaseOrderItemOption, quantity = ''): PurchaseOrderCreateLine {
  return {
    itemId: option.itemId,
    sku: option.sku,
    name: option.name,
    unit: option.unit,
    currentQuantity: option.currentQuantity,
    safetyQuantity: option.safetyQuantity,
    quantity,
    // 기본은 부품 마스터 단가, 변경 가능
    unitPrice: String(option.unitPrice),
  }
}

function toNumber(value: string): number {
  return /^\d+$/.test(value) ? Number(value) : 0
}

export function usePurchaseOrderCreateViewModel() {
  // 1. 훅
  const navigate = useNavigate()
  const userName = useAuthStore((state) => state.user?.name ?? '')
  const [picker, setPicker] = useState<PickerTarget | null>(null)
  // 품목이 있을 때 창고를 바꾸려 하면 확인을 받는다
  const [pendingWarehouse, setPendingWarehouse] = useState<string | null>(null)
  const [created, setCreated] = useState<PurchaseOrderSummary | null>(null)
  const [submitError, setSubmitError] = useState('')

  const vendors = useVendorOptions({ active: true })
  const warehouses = useAllWarehouses(true)
  const createOrder = useCreatePurchaseOrder()

  const form = useForm<PurchaseOrderCreateFormValues>({
    resolver: zodResolver(purchaseOrderCreateFormSchema),
    defaultValues: PURCHASE_ORDER_CREATE_FORM_DEFAULT_VALUES,
  })
  const { control, formState, setValue, setError, clearErrors, register } = form
  const { fields, append, update, remove, replace } = useFieldArray({ control, name: 'lines' })
  const watched = useWatch({ control })
  const values: PurchaseOrderCreateFormValues = {
    ...PURCHASE_ORDER_CREATE_FORM_DEFAULT_VALUES,
    ...watched,
    lines: (watched.lines ?? []) as PurchaseOrderCreateLine[],
  }

  // 임시저장이 없어서, 입력한 게 있으면 어떤 이동이든 확인을 받는다 (등록이 끝나면 풀림)
  const isGuarding = formState.isDirty && created === null
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isGuarding && currentLocation.pathname !== nextLocation.pathname,
  )

  // 새로고침,탭 닫기는 브라우저 기본 확인 창
  useEffect(() => {
    if (!isGuarding) return
    const handleBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isGuarding])

  // 2. 계산값
  const isBusy = createOrder.isPending
  const errors = formState.errors
  const today = dayjs().format(DATE_FORMAT)
  const etaMax = dayjs().add(PURCHASE_ORDER_ETA_MAX_DAYS, 'day').format(DATE_FORMAT)
  const lines = values.lines
  const lineCount = lines.length
  const units = new Set(lines.map((line) => line.unit))
  const totalQuantity = lines.reduce((sum, line) => sum + toNumber(line.quantity), 0)
  const totalAmount = lines.reduce(
    (sum, line) => sum + toNumber(line.quantity) * toNumber(line.unitPrice),
    0,
  )
  const isEtaPast = values.expectedArrivalDate !== '' && values.expectedArrivalDate < today
  const hasWarehouse = values.warehouseId !== ''
  const linesError = errors.lines?.message ?? errors.lines?.root?.message ?? ''

  const rows = fields.map((field, index): PurchaseOrderCreateRow => {
    const line = lines[index] ?? field
    const quantity = toNumber(line.quantity)
    const after = line.currentQuantity + quantity
    const isStockShort = line.currentQuantity < line.safetyQuantity
    const isAfterShort = after < line.safetyQuantity
    const lineErrors = errors.lines?.[index]
    return {
      key: field.id,
      itemName: line.name,
      itemSku: line.sku,
      unit: line.unit,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      stockText: formatNumber(line.currentQuantity),
      safetyText: `안전 ${formatNumber(line.safetyQuantity)}`,
      isStockShort,
      afterText: formatNumber(after),
      afterNote: isAfterShort ? '여전히 안전재고 미만' : isStockShort ? '안전재고 회복' : '충분',
      isAfterShort,
      amountText: formatWon(quantity * toNumber(line.unitPrice)),
      quantityError: lineErrors?.quantity?.message ?? '',
      unitPriceError: lineErrors?.unitPrice?.message ?? '',
    }
  })

  // 3. 동작
  const requireWarehouse = () =>
    setError(
      'warehouseId',
      { message: '부품 검색 전에 납품 창고를 먼저 선택하세요.' },
      { shouldFocus: true },
    )

  const applyWarehouse = (next: string) => {
    setValue('warehouseId', next, { shouldDirty: true, shouldValidate: true })
  }

  const handleSubmitError = (error: Error) => {
    if (!isApiError(error)) {
      setSubmitError(SUBMIT_ERROR_FALLBACK)
      return
    }
    const fieldErrors = error.fieldErrors.filter(({ field }) => SERVER_FIELD_MAP[field])
    fieldErrors.forEach(({ field, message }) => {
      const name = SERVER_FIELD_MAP[field]
      if (name) setError(name, { message })
    })
    if (fieldErrors.length === 0) setSubmitError(error.message || SUBMIT_ERROR_FALLBACK)
  }

  const submit = form.handleSubmit((formValues) => {
    if (isBusy) return
    if (formValues.expectedArrivalDate < today || formValues.expectedArrivalDate > etaMax) {
      setError(
        'expectedArrivalDate',
        { message: '도착 희망일은 오늘부터 1년 이내로 선택하세요.' },
        { shouldFocus: true },
      )
      return
    }
    setSubmitError('')
    createOrder.mutate(
      {
        vendorId: Number(formValues.vendorId),
        warehouseId: Number(formValues.warehouseId),
        expectedArrivalDate: formValues.expectedArrivalDate,
        memo: formValues.memo.trim() || null,
        lines: formValues.lines.map((line) => ({
          itemId: line.itemId,
          quantity: Number(line.quantity),
          unitPrice: Number(line.unitPrice),
        })),
        // 등록은 항상 DRAFT. 확정은 상세에서만
        confirm: false,
      },
      { onSuccess: setCreated, onError: handleSubmitError },
    )
  })

  return {
    userName,
    listHref: ROUTES.purchaseOrders,
    isBusy,

    // 주문 정보
    warehouseId: values.warehouseId,
    // 활성 권역 창고만
    warehouseOptions: [
      { value: '', label: '납품 창고 선택' },
      ...(warehouses.data ?? [])
        .filter((warehouse) => warehouse.type === WAREHOUSE_TYPE.HQ && warehouse.isActive)
        .map((warehouse) => ({ value: String(warehouse.id), label: warehouse.name })),
    ],
    warehouseError: errors.warehouseId?.message,
    changeWarehouse: (next: string) => {
      if (next === values.warehouseId) return
      if (lineCount > 0) {
        setPendingWarehouse(next)
        return
      }
      applyWarehouse(next)
    },

    vendorId: values.vendorId,
    // 활성 공급사만 (이름,코드 검색)
    vendorOptions: [
      { value: '', label: '공급사 선택' },
      ...(vendors.data ?? []).map((vendor) => ({
        value: String(vendor.id),
        label: vendor.name,
        subLabel: vendor.code,
      })),
    ],
    isVendorLoading: vendors.isPending,
    isVendorError: vendors.isError,
    vendorError: errors.vendorId?.message,
    changeVendor: (next: string) =>
      setValue('vendorId', next, { shouldDirty: true, shouldValidate: true }),

    etaField: register('expectedArrivalDate'),
    etaMin: today,
    etaMax,
    etaError:
      errors.expectedArrivalDate?.message ?? (isEtaPast ? '과거 날짜는 선택할 수 없습니다.' : ''),

    memoField: register('memo'),
    memoError: errors.memo?.message,
    memoCounter: `${values.memo.length}/${PURCHASE_ORDER_MEMO_MAX_LENGTH}`,
    memoMaxLength: PURCHASE_ORDER_MEMO_MAX_LENGTH,

    // 주문 품목
    rows,
    lineCountText: `${formatNumber(lineCount)} / ${PURCHASE_ORDER_LINE_MAX} 라인`,
    linesError,
    hasWarehouse,
    isAddDisabled: isBusy || lineCount >= PURCHASE_ORDER_LINE_MAX,
    openAddPicker: () =>
      hasWarehouse ? setPicker({ mode: 'multi', index: null }) : requireWarehouse(),
    openChangePicker: (index: number) =>
      hasWarehouse ? setPicker({ mode: 'single', index }) : requireWarehouse(),
    changeQuantity: (index: number, next: string) => {
      // 정수만 (음수,소수점 입력은 무시)
      if (!/^\d*$/.test(next)) return
      setValue(`lines.${index}.quantity`, next, { shouldDirty: true, shouldValidate: true })
    },
    changeUnitPrice: (index: number, next: string) => {
      if (!/^\d*$/.test(next)) return
      setValue(`lines.${index}.unitPrice`, next, { shouldDirty: true, shouldValidate: true })
    },
    removeLine: (index: number) => remove(index),
    totalLineText: formatNumber(lineCount),
    // 단위가 섞이면 총 수량은 표시하지 않는다
    totalQuantityText: units.size > 1 ? '— (단위 혼합)' : formatNumber(totalQuantity),
    totalAmountText: formatWon(totalAmount),

    // 부품 선택 모달
    picker:
      picker === null
        ? null
        : {
            mode: picker.mode,
            warehouseId: Number(values.warehouseId),
            // 이미 담은 부품은 고를 수 없다 (변경 중인 줄의 부품은 제외)
            excludeItemIds: lines
              .filter((_, index) => index !== picker.index)
              .map((line) => line.itemId),
          },
    closePicker: () => setPicker(null),
    pickItems: (options: PurchaseOrderItemOption[]) => {
      if (picker?.mode === 'single' && picker.index !== null) {
        const current = lines[picker.index]
        const [option] = options
        if (option) update(picker.index, toLine(option, current?.quantity ?? ''))
      } else {
        const room = PURCHASE_ORDER_LINE_MAX - lineCount
        append(options.slice(0, room).map((option) => toLine(option)))
      }
      clearErrors('lines')
      setPicker(null)
    },

    // 창고 변경 확인
    isWarehouseChangeOpen: pendingWarehouse !== null,
    confirmWarehouseChange: () => {
      if (pendingWarehouse === null) return
      replace([])
      applyWarehouse(pendingWarehouse)
      setPendingWarehouse(null)
    },
    cancelWarehouseChange: () => setPendingWarehouse(null),

    // 등록
    submitError,
    submit,
    goList: () => void navigate(ROUTES.purchaseOrders),

    // 나가기 확인 (취소 버튼, 경로, 사이드바, 뒤로 가기)
    isLeaveOpen: blocker.state === 'blocked',
    confirmLeave: () => blocker.proceed?.(),
    cancelLeave: () => blocker.reset?.(),

    // 등록 완료
    createdOrderNumber: created?.orderNumber ?? '',
    isDoneOpen: created !== null,
  }
}
