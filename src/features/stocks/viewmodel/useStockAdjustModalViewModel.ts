import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useItem } from '@/features/items/model/itemQueries'
import {
  STOCK_ADJUSTMENT_MEMO_MAX_LENGTH,
  STOCK_ADJUSTMENT_QUANTITY_MAX,
  STOCK_ADJUSTMENT_QUICK_ADDS,
  STOCK_ADJUSTMENT_REASON,
  STOCK_ADJUSTMENT_REASON_OPTIONS,
  STOCK_ADJUSTMENT_TYPE,
  STOCK_ADJUSTMENT_TYPE_CHOICES,
  STOCK_ERROR_CODE,
  type StockAdjustmentReason,
  type StockAdjustmentType,
} from '@/features/stocks/model/stock.constants'
import {
  STOCK_ADJUSTMENT_FORM_DEFAULT_VALUES,
  stockAdjustmentFormSchema,
  type StockAdjustmentFormValues,
} from '@/features/stocks/model/stockAdjustmentForm.schema'
import { useAdjustStock, useCurrentStock } from '@/features/stocks/model/stockQueries'
import { isApiError } from '@/shared/api/apiError'
import { formatNumber } from '@/shared/lib/format/number'
import { toast } from '@/shared/ui'

// 목록에서 선택한 행 (부품 x 창고)
export type StockAdjustTarget = {
  itemId: number
  itemSku: string
  itemName: string
  warehouseId: number
  warehouseName: string
}

type UseStockAdjustModalViewModelParams = {
  target: StockAdjustTarget
  onClose: () => void
}

// 서버 필드 오류 → 폼 칸
const SERVER_FIELD_MAP: Record<string, keyof StockAdjustmentFormValues | undefined> = {
  adjustmentType: 'adjustmentType',
  quantity: 'quantity',
  reason: 'reason',
  memo: 'memo',
}

// 이 오류들은 수량 칸 아래에 보여 준다
const QUANTITY_ERROR_CODES: readonly string[] = [
  STOCK_ERROR_CODE.QUANTITY_ZERO,
  STOCK_ERROR_CODE.QUANTITY_OUT_OF_RANGE,
  STOCK_ERROR_CODE.NO_CHANGE,
  STOCK_ERROR_CODE.BELOW_RESERVED,
]

// 대상 부품,창고가 그사이 없어졌거나 비활성이 됨 → 닫고 목록을 다시 받는다
const TARGET_GONE_ERROR_CODES: readonly string[] = [
  STOCK_ERROR_CODE.ITEM_INACTIVE,
  STOCK_ERROR_CODE.WAREHOUSE_INACTIVE,
  STOCK_ERROR_CODE.ITEM_NOT_FOUND,
  STOCK_ERROR_CODE.WAREHOUSE_NOT_FOUND,
]

const SUBMIT_ERROR_FALLBACK = '재고 조정을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.'

// 조정 후 예상 재고. 현재고나 수량이 없으면 null
function expectQuantity(
  current: number | undefined,
  type: StockAdjustmentType,
  quantity: string,
): number | null {
  if (current === undefined || quantity === '') return null
  const amount = Number(quantity)
  if (type === STOCK_ADJUSTMENT_TYPE.INCREASE) return current + amount
  if (type === STOCK_ADJUSTMENT_TYPE.DECREASE) return current - amount
  return amount
}

// 재고 조정 모달. 부품,창고는 목록에서 선택한 행으로 정해져 바꿀 수 없다
export function useStockAdjustModalViewModel({
  target,
  onClose,
}: UseStockAdjustModalViewModelParams) {
  // 1. 훅
  const [isDiscardOpen, setIsDiscardOpen] = useState(false)
  // 모달 안에 보여 줄 저장 오류
  const [submitError, setSubmitError] = useState('')
  // 버전 충돌: 다른 사용자가 먼저 조정함. 충돌 전에 보던 현재고를 남겨 바뀐 수량을 안내한다
  const [conflict, setConflict] = useState<{ previousQuantity: number | undefined } | null>(null)
  // 같은 제출의 재시도(응답 없음,5xx)는 같은 키로 보낸다. 입력을 바꾸거나 4xx 응답이면 새 키
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null)

  const current = useCurrentStock(target.itemId, target.warehouseId)
  // 단위는 부품 마스터에서 (재고 응답에는 없다)
  const item = useItem(target.itemId)
  const adjustStock = useAdjustStock()

  const form = useForm<StockAdjustmentFormValues>({
    resolver: zodResolver(stockAdjustmentFormSchema),
    defaultValues: STOCK_ADJUSTMENT_FORM_DEFAULT_VALUES,
  })
  const { control, formState, setValue, setError, clearErrors } = form
  const watched = useWatch({ control })
  const values: StockAdjustmentFormValues = { ...STOCK_ADJUSTMENT_FORM_DEFAULT_VALUES, ...watched }

  // 2. 계산값
  const isBusy = adjustStock.isPending
  const errors = formState.errors
  const unit = item.data?.unit ?? ''
  const currentQuantity = current.data?.currentQuantity
  const isSet = values.adjustmentType === STOCK_ADJUSTMENT_TYPE.SET
  const expected = expectQuantity(currentQuantity, values.adjustmentType, values.quantity)
  const isNegative = expected !== null && expected < 0
  // 실사 보정 값이 현재고와 같으면 바뀌는 게 없다
  const isNoChange = isSet && expected !== null && expected === currentQuantity
  const isMemoRequired = values.reason === STOCK_ADJUSTMENT_REASON.OTHER
  // 충돌 뒤 최신 현재고(version)를 다시 받는 중이면 옛 버전으로 또 보내지 않게 저장을 막는다
  const isRefreshingCurrent = conflict !== null && current.isFetching
  const isCurrentChanged =
    conflict !== null &&
    !isRefreshingCurrent &&
    currentQuantity !== undefined &&
    conflict.previousQuantity !== currentQuantity

  const quantityHint = isNegative
    ? '감소 결과가 음수입니다. 저장할 수 없습니다.'
    : isNoChange
      ? '현재고와 같습니다. 바뀌는 수량이 없습니다.'
      : isSet
        ? '0 이상 정수 (0 = 재고 소진 처리)'
        : '1 이상 정수'

  const currentNote = current.isError
    ? '현재고를 불러오지 못했습니다'
    : current.data === undefined
      ? '현재고를 불러오는 중…'
      : current.data.version === null
        ? '재고 없음, 신규 추가로 처리됩니다'
        : ''

  const expectFormula =
    expected === null || currentQuantity === undefined
      ? ''
      : values.adjustmentType === STOCK_ADJUSTMENT_TYPE.INCREASE
        ? `${formatNumber(currentQuantity)} + ${formatNumber(Number(values.quantity))}`
        : values.adjustmentType === STOCK_ADJUSTMENT_TYPE.DECREASE
          ? `${formatNumber(currentQuantity)} − ${formatNumber(Number(values.quantity))}`
          : '실측값 그대로'

  const conflictText =
    conflict === null
      ? ''
      : isRefreshingCurrent
        ? '다른 사용자가 먼저 재고를 조정했습니다. 최신 재고를 불러오는 중입니다.'
        : current.isError
          ? '다른 사용자가 먼저 재고를 조정했는데 최신 재고를 불러오지 못했습니다. 현재 재고의 다시 시도를 눌러 주세요.'
          : isCurrentChanged && conflict.previousQuantity !== undefined
            ? `다른 사용자가 먼저 재고를 조정해 현재고가 바뀌었습니다 (${formatNumber(conflict.previousQuantity)} → ${formatNumber(currentQuantity ?? 0)}${unit ? ` ${unit}` : ''}). 조정 후 예상 재고를 확인하고 다시 저장하세요.`
            : '다른 사용자가 먼저 재고를 저장했습니다. 최신 재고를 다시 불러왔으니 확인하고 다시 저장하세요.'

  // 3. 동작
  // 입력이 바뀌면 다른 제출이므로 키와 저장 오류를 비운다
  const onInputChange = () => {
    setIdempotencyKey(null)
    setSubmitError('')
  }

  const handleSubmitError = (error: Error) => {
    if (!isApiError(error)) {
      setSubmitError(SUBMIT_ERROR_FALLBACK)
      return
    }
    // 응답이 없거나 서버 오류면 저장됐을 수도 있어 같은 키로 다시 보내게 둔다
    if (error.status !== 0 && error.status < 500) setIdempotencyKey(null)

    // 다른 사용자가 먼저 조정함 → 입력은 유지하고, 다시 받은 현재고와 함께 바뀐 수량을 안내한다
    // (현재고, 목록, 이력은 useAdjustStock이 409에서 다시 받는다)
    if (error.code === STOCK_ERROR_CODE.VERSION_CONFLICT) {
      // 이 콜백은 저장을 누른 시점의 화면 값으로 만들어져, currentQuantity가 곧 '이전 수량'이다
      setConflict({ previousQuantity: currentQuantity })
      return
    }
    if (QUANTITY_ERROR_CODES.includes(error.code)) {
      setError('quantity', { message: error.message }, { shouldFocus: true })
      return
    }
    if (error.code === STOCK_ERROR_CODE.MEMO_REQUIRED) {
      setError('memo', { message: error.message }, { shouldFocus: true })
      return
    }
    if (error.status === 403 || TARGET_GONE_ERROR_CODES.includes(error.code)) {
      toast.error(error.message)
      onClose()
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
    if (!current.data || isBusy) return
    if (isNegative || isNoChange) {
      setError('quantity', { message: quantityHint }, { shouldFocus: true })
      return
    }
    const key = idempotencyKey ?? crypto.randomUUID()
    setIdempotencyKey(key)
    setSubmitError('')
    setConflict(null)
    adjustStock.mutate(
      {
        request: {
          itemId: target.itemId,
          warehouseId: target.warehouseId,
          adjustmentType: formValues.adjustmentType,
          quantity: Number(formValues.quantity),
          // 스키마에서 빈 값은 걸러진다
          reason: formValues.reason as StockAdjustmentReason,
          memo: formValues.memo.trim() || null,
          version: current.data.version,
        },
        idempotencyKey: key,
      },
      {
        onSuccess: (stock) => {
          toast.success(
            `재고 조정 완료: ${stock.itemName}, ${stock.warehouseName} → ${formatNumber(stock.currentQuantity)} ${unit}`.trim(),
          )
          onClose()
        },
        onError: handleSubmitError,
      },
    )
  })

  const requestClose = () => {
    if (isBusy) return
    if (formState.isDirty) setIsDiscardOpen(true)
    else onClose()
  }

  const changeQuantity = (raw: string) => {
    // 숫자만 (음수,소수 입력 막기)
    const digits = raw.replace(/\D/g, '')
    setValue('quantity', digits, { shouldDirty: true })
    clearErrors('quantity')
    onInputChange()
  }

  return {
    // 대상
    itemText: `${target.itemSku} ${target.itemName}`,
    warehouseName: target.warehouseName,
    unit,

    // 현재고
    currentText: currentQuantity === undefined ? '—' : formatNumber(currentQuantity),
    currentNote,
    isCurrentChanged,
    isCurrentError: current.isError,
    retryCurrent: () => void current.refetch(),

    // 조정 유형
    adjustmentType: values.adjustmentType,
    typeChoices: STOCK_ADJUSTMENT_TYPE_CHOICES,
    changeAdjustmentType: (type: StockAdjustmentType) => {
      setValue('adjustmentType', type, { shouldDirty: true })
      clearErrors('quantity')
      onInputChange()
    },

    // 수량
    quantityLabel: isSet ? '최종 수량 (실측)' : '조정 수량',
    quantity: values.quantity,
    quantityMaxLength: String(STOCK_ADJUSTMENT_QUANTITY_MAX).length,
    quantityError: errors.quantity?.message ?? '',
    quantityHint,
    isQuantityWarning: isNegative || isNoChange,
    changeQuantity,
    quickAdds: isSet ? [] : STOCK_ADJUSTMENT_QUICK_ADDS,
    addQuantity: (amount: number) =>
      changeQuantity(
        String(Math.min(Number(values.quantity || 0) + amount, STOCK_ADJUSTMENT_QUANTITY_MAX)),
      ),

    // 조정 후 예상 재고
    expectText: expected === null ? '—' : formatNumber(expected),
    expectFormula,
    isExpectNegative: isNegative,

    // 사유,메모
    reason: values.reason,
    reasonOptions: [{ value: '' as const, label: '사유 선택' }, ...STOCK_ADJUSTMENT_REASON_OPTIONS],
    reasonError: errors.reason?.message ?? '',
    changeReason: (reason: StockAdjustmentReason | '') => {
      setValue('reason', reason, { shouldDirty: true })
      clearErrors(['reason', 'memo'])
      onInputChange()
    },
    memo: values.memo,
    memoMaxLength: STOCK_ADJUSTMENT_MEMO_MAX_LENGTH,
    memoCounter: `${values.memo.length}/${STOCK_ADJUSTMENT_MEMO_MAX_LENGTH}`,
    memoError: errors.memo?.message ?? '',
    isMemoRequired,
    memoHint: isMemoRequired ? '사유가 기타이면 메모가 필수입니다' : '',
    changeMemo: (memo: string) => {
      setValue('memo', memo, { shouldDirty: true })
      clearErrors('memo')
      onInputChange()
    },

    // 저장
    submitError,
    conflictText,
    isBusy,
    // 현재고(version)를 받기 전, 충돌 뒤 최신 현재고를 다시 받는 중에는 저장할 수 없다
    isSubmitDisabled: isBusy || current.data === undefined || isRefreshingCurrent,
    submit,

    // 닫기 (작성 중이면 폐기 확인)
    requestClose,
    isDiscardOpen,
    keepEditing: () => setIsDiscardOpen(false),
    discardAndClose: () => {
      setIsDiscardOpen(false)
      onClose()
    },
  }
}
