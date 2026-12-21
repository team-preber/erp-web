// src/features/stocks/viewmodel/useFieldOutboundViewModel.ts (새 파일 전체)
import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useFindPartBySku, type PartOption } from '@/features/items'
import {
  FIELD_OUTBOUND_ERROR_CODE,
  FIELD_OUTBOUND_LINE_MAX,
  FIELD_OUTBOUND_MEMO_MAX_LENGTH,
  FIELD_OUTBOUND_QUANTITY_MAX,
  FIELD_OUTBOUND_REASON,
  FIELD_OUTBOUND_REASON_OPTIONS,
  SCAN_DUPLICATE_IGNORE_MS,
  SCAN_MESSAGE_HIDE_MS,
  STOCK_INPUT_METHOD,
} from '@/features/stocks/model/fieldOutbound.constants'
import type {
  FieldOutboundReason,
  FieldOutboundResult,
  StockInputMethod,
} from '@/features/stocks/model/fieldOutbound.types'
import {
  FIELD_OUTBOUND_FORM_DEFAULT_VALUES,
  fieldOutboundFormSchema,
  type FieldOutboundFormValues,
} from '@/features/stocks/model/fieldOutboundForm.schema'
import { useRegisterFieldOutbound } from '@/features/stocks/model/fieldOutboundQueries'
import { STOCK_MOVEMENT_TYPE } from '@/features/stocks/model/stock.constants'
import { useMyWarehouse } from '@/features/warehouses'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { ROUTES } from '@/shared/constants/routes'
import { formatNumber, formatWon } from '@/shared/lib/format/number'
import { playScanSound } from '@/shared/lib/sound/scanSound'

// 출고 목록 한 줄 (스캔한 부품)
export type FieldOutboundLine = {
  itemId: number
  sku: string
  name: string
  unit: string
  currentQuantity: number
  safetyQuantity: number
  unitPrice: number
  quantity: number
  inputMethod: StockInputMethod
}

// 출고 후 재고 표시: 충분 · 안전재고 미만 · 재고 부족(현재고 초과)
export type AfterStockTone = 'normal' | 'low' | 'over'

// 화면에 그릴 한 줄 (계산값까지)
export type FieldOutboundRow = FieldOutboundLine & {
  currentQuantityText: string
  safetyQuantityText: string
  quantityText: string
  afterQuantityText: string
  afterTone: AfterStockTone
  afterNoteText: string
  amountText: string
  error: string
  canDecrease: boolean
  canIncrease: boolean
}

export type ScanMessage = {
  // 스캔할 때마다 바뀌는 번호. 같은 문구가 다시 떠도 화면이 '새로 찍혔다'고 알 수 있게 한다
  id: number
  tone: 'success' | 'warning' | 'danger'
  text: string
}

const SUBMIT_ERROR_FALLBACK = '현장 출고를 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.'

const AFTER_NOTE_TEXT: Record<AfterStockTone, string> = {
  normal: '충분',
  low: '안전재고 미만',
  over: '재고 부족',
}

// "브레이크 패드 (BRK-PAD-FR-001)"
function partText(name: string, sku: string): string {
  return `${name} (${sku})`
}

function toLine(part: PartOption, inputMethod: StockInputMethod): FieldOutboundLine {
  return {
    itemId: part.itemId,
    sku: part.sku,
    name: part.name,
    unit: part.unit,
    currentQuantity: part.currentQuantity,
    safetyQuantity: part.safetyQuantity,
    unitPrice: part.unitPrice,
    quantity: 1,
    inputMethod,
  }
}

// 줄 수량 검사. 문제가 없으면 ''
function quantityError(line: FieldOutboundLine): string {
  if (!Number.isInteger(line.quantity) || line.quantity < 1) return '1 이상 정수를 입력하세요'
  if (line.quantity > FIELD_OUTBOUND_QUANTITY_MAX) {
    return `수량은 ${formatNumber(FIELD_OUTBOUND_QUANTITY_MAX)} 이하여야 합니다`
  }
  if (line.quantity > line.currentQuantity) {
    return `현재고(${formatNumber(line.currentQuantity)})를 초과할 수 없습니다`
  }
  return ''
}

function afterToneOf(line: FieldOutboundLine): AfterStockTone {
  const after = line.currentQuantity - line.quantity
  if (after < 0) return 'over'
  return after < line.safetyQuantity ? 'low' : 'normal'
}

// 서버 오류 field "lines[2].quantity" → 2
function lineIndexOf(field: string): number | null {
  const match = /^lines\[(\d+)\]/.exec(field)
  return match ? Number(match[1]) : null
}

// SO-07 현장 출고 등록. 스캔한 부품을 모아 한 번에 출고한다 (작업번호 하나)
export function useFieldOutboundViewModel() {
  // 1. 훅
  const userName = useAuthStore((state) => state.user?.name ?? '')
  const myWarehouse = useMyWarehouse(true)
  const findPartBySku = useFindPartBySku()
  const registerOutbound = useRegisterFieldOutbound()
  const form = useForm<FieldOutboundFormValues>({
    resolver: zodResolver(fieldOutboundFormSchema),
    defaultValues: FIELD_OUTBOUND_FORM_DEFAULT_VALUES,
  })
  const [reason, memo] = useWatch({ control: form.control, name: ['reason', 'memo'] })
  const [lines, setLines] = useState<FieldOutboundLine[]>([])
  const [scanCode, setScanCode] = useState('')
  const [scanMessage, setScanMessage] = useState<ScanMessage | null>(null)
  // 응답을 기다리는 부품 조회 수. 0보다 크면 등록을 막는다
  const [pendingScanCount, setPendingScanCount] = useState(0)
  // 현재고를 다시 받지 못한 품목 (재고 충돌 뒤). 다시 불러오기 전에는 등록을 막는다
  const [staleItemIds, setStaleItemIds] = useState<number[]>([])
  // 서버가 알려 준 줄 오류 (재고 부족 등). 부품 ID → 문구
  const [serverLineErrors, setServerLineErrors] = useState<Record<number, string>>({})
  const [submitError, setSubmitError] = useState('')
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isResetOpen, setIsResetOpen] = useState(false)
  // 웹 카메라 스캔 (기본 켜짐, 디자인 결정)
  const [isCameraOn, setIsCameraOn] = useState(true)
  const [result, setResult] = useState<FieldOutboundResult | null>(null)
  // 같은 제출의 재시도(응답 없음, 5xx)는 같은 키로. 입력을 바꾸거나 4xx면 새 키
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null)
  // 마지막으로 읽은 코드와 시각 (1초 안 중복 무시). 화면에 안 그리는 값이라 ref
  const lastScanRef = useRef<{ code: string; at: number } | null>(null)
  // 스캔 결과 번호 (ScanMessage.id)
  const scanCountRef = useRef(0)
  // 출고 목록의 최신 값. 조회 응답이 늦게 도착해도 렌더를 기다리지 않고 지금 목록 기준으로 판단한다
  const linesRef = useRef<FieldOutboundLine[]>([])
  // 출고 작업 번호. 초기화 · 등록 성공 때 바뀌어, 그 전에 시작한 조회 응답은 버린다
  const sessionRef = useRef(0)

  // 스캔 결과 문구는 잠시 뒤 사라진다. 새로 스캔하면 타이머를 처음부터 다시 잰다
  useEffect(() => {
    if (!scanMessage) return
    const timer = window.setTimeout(
      () => setScanMessage(null),
      SCAN_MESSAGE_HIDE_MS[scanMessage.tone],
    )
    return () => window.clearTimeout(timer)
  }, [scanMessage])

  // 2. 계산값
  const warehouseId = myWarehouse.data?.id
  const isBusy = registerOutbound.isPending
  const isScanning = pendingScanCount > 0
  const rows: FieldOutboundRow[] = lines.map((line) => {
    const afterTone = afterToneOf(line)
    return {
      ...line,
      currentQuantityText: formatNumber(line.currentQuantity),
      safetyQuantityText: formatNumber(line.safetyQuantity),
      quantityText: line.quantity > 0 ? String(line.quantity) : '',
      afterQuantityText:
        afterTone === 'over' ? '—' : formatNumber(line.currentQuantity - line.quantity),
      afterTone,
      afterNoteText: AFTER_NOTE_TEXT[afterTone],
      amountText: formatWon(line.unitPrice * line.quantity),
      error:
        serverLineErrors[line.itemId] ||
        (staleItemIds.includes(line.itemId) ? '현재고를 다시 불러오지 못했습니다' : '') ||
        quantityError(line),
      canDecrease: !isBusy && line.quantity > 1,
      canIncrease: !isBusy && line.quantity < line.currentQuantity,
    }
  })
  const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0)
  const totalAmount = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
  const hasLineError = rows.some((row) => row.error !== '')
  const hasOverLine = rows.some((row) => row.afterTone === 'over')

  // 3. 동작
  // 입력이 바뀌면 다른 제출이므로 멱등 키와 저장 오류를 비운다
  const resetSubmission = () => {
    setIdempotencyKey(null)
    setSubmitError('')
  }

  // 목록을 바꿀 때는 항상 여기로: ref와 화면 상태를 같이 바꾼다
  const replaceLines = (update: (previous: FieldOutboundLine[]) => FieldOutboundLine[]) => {
    const next = update(linesRef.current)
    linesRef.current = next
    setLines(next)
  }

  // 사용자가 목록을 바꾼 경우 (다른 제출이 되므로 멱등 키도 비운다)
  const updateLines = (update: (previous: FieldOutboundLine[]) => FieldOutboundLine[]) => {
    replaceLines(update)
    resetSubmission()
  }

  // 스캔 결과 문구 + 소리 (화면을 안 보고 연달아 찍어도 결과를 알 수 있게)
  const showScanMessage = (tone: ScanMessage['tone'], text: string) => {
    scanCountRef.current += 1
    setScanMessage({ id: scanCountRef.current, tone, text })
    playScanSound(tone === 'success' ? 'success' : 'error')
  }

  const clearLineError = (itemId: number) => {
    setServerLineErrors((previous) => {
      const next = { ...previous }
      delete next[itemId]
      return next
    })
  }

  // 이미 목록에 있는 부품을 다시 스캔 → 수량 +1 (현재고를 넘으면 막는다)
  const increase = (line: FieldOutboundLine) => {
    if (line.quantity + 1 > line.currentQuantity) {
      showScanMessage(
        'warning',
        `재고 부족 - ${partText(line.name, line.sku)} · 현재고 ${formatNumber(line.currentQuantity)}개까지 출고할 수 있습니다`,
      )
      return
    }
    updateLines((previous) =>
      previous.map((item) =>
        item.itemId === line.itemId ? { ...item, quantity: item.quantity + 1 } : item,
      ),
    )
    clearLineError(line.itemId)
    // 같은 부품을 다시 찍으면 문구가 같아지므로 바뀐 수량을 붙인다
    showScanMessage(
      'success',
      `추가 - ${partText(line.name, line.sku)} · 수량 ${formatNumber(line.quantity + 1)}`,
    )
  }

  const scan = async (rawCode: string, inputMethod: StockInputMethod) => {
    const code = rawCode.trim().toUpperCase()
    if (!code || warehouseId === undefined) return
    // 스캐너가 같은 코드를 연달아 두 번 보내는 경우를 거른다
    const now = Date.now()
    const last = lastScanRef.current
    if (last && last.code === code && now - last.at < SCAN_DUPLICATE_IGNORE_MS) return
    lastScanRef.current = { code, at: now }

    // 이미 목록에 있으면 서버를 다시 부르지 않는다
    const existing = linesRef.current.find((line) => line.sku.toUpperCase() === code)
    if (existing) {
      increase(existing)
      return
    }
    if (linesRef.current.length >= FIELD_OUTBOUND_LINE_MAX) {
      showScanMessage('danger', `한 번에 ${FIELD_OUTBOUND_LINE_MAX}개 부품까지 출고할 수 있습니다`)
      return
    }

    const session = sessionRef.current
    setPendingScanCount((count) => count + 1)
    try {
      const part = await findPartBySku(warehouseId, code)
      // 기다리는 사이 초기화 · 등록 성공으로 새 출고가 시작됐으면 이 응답은 버린다
      if (session !== sessionRef.current) return
      // 검색 API는 활성 부품만 주므로 미등록과 비활성이 구분되지 않는다
      if (!part) {
        showScanMessage('danger', `미등록 - 등록되지 않았거나 사용 중지된 부품입니다 (${code})`)
        return
      }
      if (part.currentQuantity <= 0) {
        showScanMessage('danger', `재고 없음 - ${partText(part.name, part.sku)}`)
        return
      }
      // 조회하는 사이 같은 부품이 먼저 들어왔거나 목록이 찼을 수 있어, 지금 목록으로 다시 확인한다
      const added = linesRef.current.find((line) => line.itemId === part.itemId)
      if (added) {
        increase(added)
        return
      }
      if (linesRef.current.length >= FIELD_OUTBOUND_LINE_MAX) {
        showScanMessage(
          'danger',
          `한 번에 ${FIELD_OUTBOUND_LINE_MAX}개 부품까지 출고할 수 있습니다`,
        )
        return
      }
      updateLines((previous) => [...previous, toLine(part, inputMethod)])
      showScanMessage('success', `추가 - ${partText(part.name, part.sku)}`)
    } catch {
      if (session !== sessionRef.current) return
      showScanMessage('danger', `부품을 조회하지 못했습니다. 다시 스캔해 주세요 (${code})`)
    } finally {
      setPendingScanCount((count) => count - 1)
    }
  }

  // 입력칸 Enter (USB · 블루투스 스캐너도 키보드처럼 여기로 들어온다)
  const submitScan = () => {
    const code = scanCode
    setScanCode('')
    void scan(code, STOCK_INPUT_METHOD.MANUAL)
  }

  const changeQuantity = (itemId: number, value: string) => {
    const quantity = value === '' ? 0 : Number(value)
    updateLines((previous) =>
      previous.map((line) => (line.itemId === itemId ? { ...line, quantity } : line)),
    )
    clearLineError(itemId)
  }

  // 수량 칸에서 포커스가 빠질 때: 비었거나 1 미만이면 1로 되돌린다
  const fixQuantity = (itemId: number) => {
    const line = linesRef.current.find((item) => item.itemId === itemId)
    if (!line || line.quantity >= 1) return
    updateLines((previous) =>
      previous.map((item) => (item.itemId === itemId ? { ...item, quantity: 1 } : item)),
    )
  }

  // − · + 버튼. 1 아래, 현재고 위로는 가지 않는다
  const stepQuantity = (itemId: number, delta: 1 | -1) => {
    updateLines((previous) =>
      previous.map((line) =>
        line.itemId === itemId
          ? {
              ...line,
              quantity: Math.min(Math.max(line.quantity + delta, 1), line.currentQuantity),
            }
          : line,
      ),
    )
    clearLineError(itemId)
  }

  const removeLine = (itemId: number) => {
    updateLines((previous) => previous.filter((line) => line.itemId !== itemId))
    clearLineError(itemId)
    setStaleItemIds((ids) => ids.filter((id) => id !== itemId))
  }

  // 새 출고를 시작한다: 목록 · 오류를 비우고, 진행 중인 조회 응답은 버리게 한다
  const startNewSession = () => {
    sessionRef.current += 1
    replaceLines(() => [])
    setServerLineErrors({})
    setStaleItemIds([])
    setScanMessage(null)
    setIdempotencyKey(null)
    setSubmitError('')
    form.reset(FIELD_OUTBOUND_FORM_DEFAULT_VALUES)
  }

  // 초기화 확인 → 품목과 출고 정보(사유 · 메모)를 모두 비운다
  const confirmReset = () => {
    startNewSession()
    setIsResetOpen(false)
  }

  // 다른 사람이 먼저 출고해 현재고가 바뀐 경우: 목록 부품의 현재고를 다시 받는다
  const refreshLines = async (targets: FieldOutboundLine[]) => {
    if (warehouseId === undefined || targets.length === 0) return
    const session = sessionRef.current
    const parts = await Promise.all(
      targets.map((line) => findPartBySku(warehouseId, line.sku).catch(() => undefined)),
    )
    if (session !== sessionRef.current) return
    const partById = new Map(targets.map((line, index) => [line.itemId, parts[index]]))
    // 조회 실패한 품목은 표시해 두고 '현재고 다시 불러오기'로 다시 시도하게 한다
    setStaleItemIds(
      targets.filter((_, index) => parts[index] === undefined).map((line) => line.itemId),
    )
    // 그사이 사용 중지된 품목은 조용히 빼지 않고, 줄에 알려 사용자가 지우게 한다
    const goneErrors = Object.fromEntries(
      targets
        .filter((_, index) => parts[index] === null)
        .map((line) => [line.itemId, '사용할 수 없는 부품입니다. 목록에서 삭제해 주세요']),
    )
    if (Object.keys(goneErrors).length > 0) {
      setServerLineErrors((previous) => ({ ...previous, ...goneErrors }))
    }
    replaceLines((previous) =>
      previous.map((line) => {
        const part = partById.get(line.itemId)
        if (!part) return line
        return {
          ...line,
          currentQuantity: part.currentQuantity,
          safetyQuantity: part.safetyQuantity,
          unitPrice: part.unitPrice,
        }
      }),
    )
  }

  const handleSubmitError = (error: Error, submitted: FieldOutboundLine[]) => {
    setIsConfirmOpen(false)
    if (!isApiError(error)) {
      setSubmitError(SUBMIT_ERROR_FALLBACK)
      return
    }
    // 응답이 없거나 서버 오류면 처리됐을 수도 있어 같은 키로 다시 보내게 둔다
    if (error.status !== 0 && error.status < 500) setIdempotencyKey(null)

    // 줄 오류 "lines[i].quantity" → 보낸 순서의 i번째 부품
    const lineErrors: Record<number, string> = {}
    error.fieldErrors.forEach(({ field, message }) => {
      const index = lineIndexOf(field)
      const line = index === null ? undefined : submitted[index]
      if (line) lineErrors[line.itemId] = message
    })
    if (Object.keys(lineErrors).length > 0) setServerLineErrors(lineErrors)

    if (
      error.code === FIELD_OUTBOUND_ERROR_CODE.INSUFFICIENT ||
      error.code === FIELD_OUTBOUND_ERROR_CODE.ITEM_INACTIVE
    ) {
      void refreshLines(submitted)
    }
    // 메모 오류는 전용 코드(기타 사유 메모 누락)든 일반 400의 memo 필드 오류든 메모 칸에 붙인다
    const memoFieldError = error.fieldErrors.find(({ field }) => field === 'memo')
    if (error.code === FIELD_OUTBOUND_ERROR_CODE.MEMO_REQUIRED || memoFieldError) {
      form.setError(
        'memo',
        { message: memoFieldError?.message ?? error.message },
        { shouldFocus: true },
      )
      return
    }
    setSubmitError(error.message || SUBMIT_ERROR_FALLBACK)
  }

  // 등록 버튼: 폼 · 줄 검사를 통과하면 확인 모달을 연다
  const openConfirm = form.handleSubmit(() => {
    if (lines.length === 0) {
      setSubmitError('출고할 부품을 먼저 스캔해 주세요')
      return
    }
    // 조회 중인 부품이 등록에서 빠지지 않게, 조회가 끝난 뒤에 등록한다
    if (isScanning) {
      setSubmitError('부품 조회가 끝난 뒤 다시 등록해 주세요')
      return
    }
    if (hasLineError) {
      setSubmitError('출고 품목을 확인해 주세요')
      return
    }
    setSubmitError('')
    setIsConfirmOpen(true)
  })

  // 확인 모달의 등록
  const confirm = () => {
    if (registerOutbound.isPending || isScanning) return
    const key = idempotencyKey ?? crypto.randomUUID()
    setIdempotencyKey(key)
    const values = form.getValues()
    const submitted = linesRef.current
    registerOutbound.mutate(
      {
        request: {
          reason: values.reason,
          memo: values.memo.trim() || null,
          lines: submitted.map((line) => ({
            itemId: line.itemId,
            quantity: line.quantity,
            inputMethod: line.inputMethod,
          })),
        },
        idempotencyKey: key,
      },
      {
        onSuccess: (outbound) => {
          setIsConfirmOpen(false)
          setResult(outbound)
          startNewSession()
        },
        onError: (error) => handleSubmitError(error, submitted),
      },
    )
  }

  return {
    // 창고 (출고 창고 = 내 지점 창고)
    isWarehouseLoading: myWarehouse.isPending,
    isWarehouseError: myWarehouse.isError,
    retryWarehouse: () => void myWarehouse.refetch(),

    // 출고 정보
    workOrderText: '자동 생성',
    actorName: userName,
    warehouseName: myWarehouse.data?.name ?? '',
    // 사용 사유 버튼 4개 (선택된 것 표시)
    reasonChoices: FIELD_OUTBOUND_REASON_OPTIONS.map((option) => ({
      ...option,
      isSelected: option.value === reason,
    })),
    changeReason: (value: FieldOutboundReason) => {
      form.setValue('reason', value, { shouldValidate: form.formState.isSubmitted })
      resetSubmission()
    },
    memoField: form.register('memo', { onChange: resetSubmission }),
    memoError: form.formState.errors.memo?.message ?? '',
    memoMaxLength: FIELD_OUTBOUND_MEMO_MAX_LENGTH,
    memoCounter: `${memo.length}/${FIELD_OUTBOUND_MEMO_MAX_LENGTH}`,
    memoPlaceholder:
      reason === FIELD_OUTBOUND_REASON.OTHER
        ? '기타 사유를 입력하세요 (필수)'
        : '특이사항, 고객 요청 등',
    isMemoRequired: reason === FIELD_OUTBOUND_REASON.OTHER,

    // 스캔
    scanCode,
    changeScanCode: setScanCode,
    submitScan,
    isCameraOn,
    toggleCamera: () => setIsCameraOn((isOn) => !isOn),
    // 카메라가 읽은 바코드. 모달이 떠 있거나 등록 중이면 뒤에서 품목이 늘지 않게 무시한다
    scanBarcode: (code: string) => {
      if (isBusy || isConfirmOpen || isResetOpen || result !== null) return
      void scan(code, STOCK_INPUT_METHOD.BARCODE_SCAN)
    },
    isScanning,
    scanMessage,
    isScanDisabled: warehouseId === undefined,

    // 출고 목록
    rows,
    isEmpty: rows.length === 0,
    linesError: hasOverLine ? '현재고를 초과한 품목이 있습니다' : '',
    // 현재고를 다시 받지 못한 품목이 있으면 '다시 불러오기'
    hasStaleLines: staleItemIds.length > 0,
    refreshStaleLines: () =>
      void refreshLines(linesRef.current.filter((line) => staleItemIds.includes(line.itemId))),
    changeQuantity,
    fixQuantity,
    stepQuantity,
    removeLine,
    itemCountText: formatNumber(lines.length),
    totalQuantityText: formatNumber(totalQuantity),
    totalAmountText: formatWon(totalAmount),

    // 등록
    openConfirm,
    isConfirmOpen,
    closeConfirm: () => setIsConfirmOpen(false),
    confirm,
    isBusy,
    submitError,

    // 초기화 (품목 · 출고 정보 모두)
    isResetDisabled: isBusy || (lines.length === 0 && memo === ''),
    isResetOpen,
    openReset: () => setIsResetOpen(true),
    closeReset: () => setIsResetOpen(false),
    confirmReset,

    // 완료
    isDoneOpen: result !== null,
    continueScan: () => setResult(null),
    movementHistoryHref: `${ROUTES.inventoryMovements}?${new URLSearchParams({
      type: STOCK_MOVEMENT_TYPE.FIELD_OUTBOUND,
    })}`,
  }
}
