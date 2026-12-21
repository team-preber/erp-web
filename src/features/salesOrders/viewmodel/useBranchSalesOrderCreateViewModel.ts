import { zodResolver } from '@hookform/resolvers/zod'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { useBlocker, useLocation, useNavigate } from 'react-router'
import type { PartOption, PartPickerMode } from '@/features/items'
import {
  SALES_ORDER_ERROR_CODE,
  SALES_ORDER_MAX_ARRIVAL_DAYS,
  SALES_ORDER_MAX_LINES,
  SALES_ORDER_MEMO_MAX_LENGTH,
  URGENCY,
} from '@/features/salesOrders/model/salesOrder.constants'
import type { BranchOrderCreateState } from '@/features/salesOrders/model/salesOrder.types'
import {
  SALES_ORDER_CREATE_FORM_DEFAULT_VALUES,
  salesOrderCreateFormSchema,
  type SalesOrderCreateFormValues,
  type SalesOrderCreateLine,
} from '@/features/salesOrders/model/salesOrderCreateForm.schema'
import { useCreateSalesOrder } from '@/features/salesOrders/model/salesOrderQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { ROUTES } from '@/shared/constants/routes'
import { readBackTo } from '@/shared/lib/navigation/backTo'
import { formatNumber } from '@/shared/lib/format/number'
import { toast } from '@/shared/ui'

export type BranchSalesOrderCreateRow = {
  key: string
  itemName: string
  itemSku: string
  unit: string
  quantity: string
  stockText: string
  // 현재고 < 안전재고
  isStockShort: boolean
  safetyText: string
  isUrgent: boolean
  itemError: string
  quantityError: string
}

type PickerTarget = { mode: PartPickerMode; index: number | null }

const DATE_FORMAT = 'YYYY-MM-DD'
const SUBMIT_ERROR_FALLBACK = '발주 요청을 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.'
// 서버 errors의 라인 위치: lines[0].itemId (0부터)
const LINE_ITEM_FIELD = /^lines\[(\d+)\]\.itemId$/

function toLine(option: PartOption, current?: SalesOrderCreateLine): SalesOrderCreateLine {
  return {
    itemId: option.itemId,
    sku: option.sku,
    name: option.name,
    unit: option.unit,
    currentQuantity: option.currentQuantity,
    safetyQuantity: option.safetyQuantity,
    // 부품만 바꾸는 경우 입력해 둔 수량 · 긴급은 유지
    quantity: current?.quantity ?? '',
    isUrgent: current?.isUrgent ?? false,
  }
}

function toNumber(value: string): number {
  return /^\d+$/.test(value) ? Number(value) : 0
}

// DA-02 부족 재고에서 '발주 요청'으로 넘어온 부품 (라우터 state). 없거나 형식이 틀리면 빈 목록
function toPrefillLines(state: unknown): SalesOrderCreateLine[] {
  if (typeof state !== 'object' || state === null || !('prefillItems' in state)) return []
  const { prefillItems } = state as BranchOrderCreateState
  if (!Array.isArray(prefillItems)) return []
  return prefillItems.slice(0, SALES_ORDER_MAX_LINES).map((item) => ({
    itemId: item.itemId,
    sku: item.sku,
    name: item.name,
    unit: item.unit,
    currentQuantity: item.currentQuantity,
    safetyQuantity: item.safetyQuantity,
    quantity: '',
    isUrgent: false,
  }))
}

// 등록 성공 후 목록 이동은 나가기 확인을 띄우지 않는다
function isSubmittedNavigation(state: unknown): boolean {
  return typeof state === 'object' && state !== null && 'isSubmitted' in state
}

export function useBranchSalesOrderCreateViewModel() {
  // 1. 훅
  const navigate = useNavigate()
  const location = useLocation()
  const userName = useAuthStore((state) => state.user?.name ?? '')
  const branchName = useAuthStore((state) => state.user?.tenancy.name ?? '')
  const branchWarehouseId = useAuthStore((state) => state.user?.tenancy.warehouseId ?? null)
  const [picker, setPicker] = useState<PickerTarget | null>(null)
  // 검증을 통과해 제출 확인 창에 올라간 값
  const [pendingValues, setPendingValues] = useState<SalesOrderCreateFormValues | null>(null)
  const [submitError, setSubmitError] = useState('')
  const createOrder = useCreateSalesOrder()

  const form = useForm<SalesOrderCreateFormValues>({
    resolver: zodResolver(salesOrderCreateFormSchema),
    // 대시보드에서 고른 부품이 있으면 품목에 미리 채운다 (처음 한 번만 읽힘)
    defaultValues: {
      ...SALES_ORDER_CREATE_FORM_DEFAULT_VALUES,
      lines: toPrefillLines(location.state),
    },
  })
  const { control, formState, setValue, setError, clearErrors, register } = form
  const { fields, append, update, remove } = useFieldArray({ control, name: 'lines' })
  const watched = useWatch({ control })
  const values: SalesOrderCreateFormValues = {
    ...SALES_ORDER_CREATE_FORM_DEFAULT_VALUES,
    ...watched,
    lines: (watched.lines ?? []) as SalesOrderCreateLine[],
  }

  // 임시저장이 없어서 입력한 게 있으면 다른 화면 이동 전에 확인
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      formState.isDirty &&
      currentLocation.pathname !== nextLocation.pathname &&
      !isSubmittedNavigation(nextLocation.state),
  )

  // 새로고침 · 탭 닫기는 브라우저 기본 확인 창
  useEffect(() => {
    if (!formState.isDirty) return
    const handleBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [formState.isDirty])

  // 2. 계산값
  const isBusy = createOrder.isPending
  const errors = formState.errors
  const arrivalMin = dayjs().add(1, 'day').format(DATE_FORMAT)
  const arrivalMax = dayjs().add(SALES_ORDER_MAX_ARRIVAL_DAYS, 'day').format(DATE_FORMAT)
  const lines = values.lines
  const lineCount = lines.length
  const totalQuantity = lines.reduce((sum, line) => sum + toNumber(line.quantity), 0)
  const urgentCount = lines.filter((line) => line.isUrgent).length
  const linesError = errors.lines?.message ?? errors.lines?.root?.message ?? ''

  const rows = fields.map((field, index): BranchSalesOrderCreateRow => {
    const line = lines[index] ?? field
    const isStockShort = line.currentQuantity < line.safetyQuantity
    const lineErrors = errors.lines?.[index]
    return {
      key: field.id,
      itemName: line.name,
      itemSku: line.sku,
      unit: line.unit,
      quantity: line.quantity,
      stockText: formatNumber(line.currentQuantity),
      isStockShort,
      safetyText: formatNumber(line.safetyQuantity),
      isUrgent: line.isUrgent,
      itemError: lineErrors?.itemId?.message ?? '',
      quantityError: lineErrors?.quantity?.message ?? '',
    }
  })

  // 3. 동작
  const handleSubmitError = (error: Error) => {
    if (!isApiError(error)) {
      setSubmitError(SUBMIT_ERROR_FALLBACK)
      return
    }
    if (error.code === SALES_ORDER_ERROR_CODE.INVALID_ARRIVAL_DATE) {
      setError('desiredArrivalDate', { message: error.message }, { shouldFocus: true })
      return
    }
    // 비활성 · 미등록 부품: 해당 라인에 표시
    const itemErrors = error.fieldErrors.filter(({ field }) => LINE_ITEM_FIELD.test(field))
    itemErrors.forEach(({ field, message }) => {
      const index = Number(LINE_ITEM_FIELD.exec(field)?.[1])
      setError(`lines.${index}.itemId`, { message })
    })
    if (itemErrors.length > 0) {
      setSubmitError(
        '사용할 수 없는 부품이 있습니다. 해당 라인을 삭제하거나 다른 부품으로 바꿔 주세요.',
      )
      return
    }
    // 담당 공급 창고 미지정 · 비활성 (409): 사용자가 고칠 수 없는 설정 문제
    if (error.code === SALES_ORDER_ERROR_CODE.SHIP_WAREHOUSE_NOT_MAPPED) {
      setSubmitError(`${error.message} 본사에 문의해 주세요.`)
      return
    }
    setSubmitError(error.message || SUBMIT_ERROR_FALLBACK)
  }

  // 1단계: 폼 검증 + 날짜 범위 → 통과하면 확인 창
  const requestSubmit = form.handleSubmit((formValues) => {
    if (formValues.desiredArrivalDate < arrivalMin || formValues.desiredArrivalDate > arrivalMax) {
      setError(
        'desiredArrivalDate',
        { message: `도착 희망일은 내일부터 ${SALES_ORDER_MAX_ARRIVAL_DAYS}일 이내로 선택하세요.` },
        { shouldFocus: true },
      )
      return
    }
    setSubmitError('')
    setPendingValues(formValues)
  })

  // 2단계: 확인 창에서 제출
  const confirmSubmit = () => {
    if (pendingValues === null || isBusy) return
    createOrder.mutate(
      {
        desiredArrivalDate: pendingValues.desiredArrivalDate,
        requestMemo: pendingValues.requestMemo.trim() || undefined,
        lines: pendingValues.lines.map((line) => ({
          itemId: line.itemId,
          quantity: Number(line.quantity),
          urgency: line.isUrgent ? URGENCY.URGENT : URGENCY.NORMAL,
        })),
      },
      {
        // 명세: 등록 후 목록으로 이동해 다시 조회 (Query 훅이 목록 · KPI 무효화)
        onSuccess: (summary) => {
          setPendingValues(null)
          toast.success(`${summary.orderNumber} 발주 요청을 등록했습니다`)
          void navigate(ROUTES.branchOrders, { state: { isSubmitted: true } })
        },
        onError: (error) => {
          setPendingValues(null)
          handleSubmitError(error)
        },
      },
    )
  }

  return {
    userName,
    branchName,
    listHref: ROUTES.branchOrders,
    // 대시보드 등에서 들어왔으면 '취소'는 그 화면으로, 아니면 목록으로
    cancelHref: readBackTo(location.state) ?? ROUTES.branchOrders,
    isBusy,

    // 요청 정보
    arrivalField: register('desiredArrivalDate'),
    arrivalMin,
    arrivalMax,
    arrivalError: errors.desiredArrivalDate?.message,
    memoField: register('requestMemo'),
    memoError: errors.requestMemo?.message,
    memoCounter: `${values.requestMemo.length}/${SALES_ORDER_MEMO_MAX_LENGTH}`,
    memoMaxLength: SALES_ORDER_MEMO_MAX_LENGTH,

    // 요청 품목
    rows,
    lineCountText: `${formatNumber(lineCount)} / ${SALES_ORDER_MAX_LINES} 라인`,
    linesError,
    isAddDisabled: isBusy || lineCount >= SALES_ORDER_MAX_LINES,
    openAddPicker: () => setPicker({ mode: 'multi', index: null }),
    openChangePicker: (index: number) => setPicker({ mode: 'single', index }),
    changeQuantity: (index: number, next: string) => {
      // 정수만 (음수 · 소수점 입력은 무시)
      if (!/^\d*$/.test(next)) return
      setValue(`lines.${index}.quantity`, next, {
        shouldDirty: true,
        shouldValidate: formState.isSubmitted,
      })
    },
    toggleUrgent: (index: number) =>
      setValue(`lines.${index}.isUrgent`, !lines[index]?.isUrgent, { shouldDirty: true }),
    removeLine: (index: number) => remove(index),
    totalLineText: formatNumber(lineCount),
    totalQuantityText: formatNumber(totalQuantity),
    urgentCountText: formatNumber(urgentCount),

    // 부품 검색 모달 (현재고는 내 지점 창고 기준)
    picker:
      picker === null || branchWarehouseId === null
        ? null
        : {
            mode: picker.mode,
            warehouseId: branchWarehouseId,
            // 이미 담은 부품은 고를 수 없다 (바꾸는 중인 줄의 부품은 제외)
            excludeItemIds: lines
              .filter((_, index) => index !== picker.index)
              .map((line) => line.itemId),
          },
    closePicker: () => setPicker(null),
    pickItems: (options: PartOption[]) => {
      if (picker?.mode === 'single' && picker.index !== null) {
        const [option] = options
        if (option) update(picker.index, toLine(option, lines[picker.index]))
      } else {
        const room = SALES_ORDER_MAX_LINES - lineCount
        append(options.slice(0, room).map((option) => toLine(option)))
      }
      clearErrors('lines')
      setPicker(null)
    },

    // 제출
    submitError,
    requestSubmit,
    isConfirmOpen: pendingValues !== null,
    confirmText:
      '제출하면 요청 상태로 본사에 접수되고, 이후에는 수정할 수 없습니다.' +
      (urgentCount > 0
        ? ` 긴급 라인 ${formatNumber(urgentCount)}건이 있어 긴급 요청(URGENT)으로 표시됩니다.`
        : ''),
    confirmSubmit,
    cancelSubmit: () => {
      if (!isBusy) setPendingValues(null)
    },

    // 나가기 확인 (취소 버튼 · 경로 · 사이드바 · 뒤로 가기)
    isLeaveOpen: blocker.state === 'blocked',
    confirmLeave: () => blocker.proceed?.(),
    cancelLeave: () => blocker.reset?.(),
  }
}
