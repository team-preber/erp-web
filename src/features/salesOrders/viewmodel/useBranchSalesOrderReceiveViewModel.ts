import { zodResolver } from '@hookform/resolvers/zod'
import dayjs from 'dayjs'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router'
import {
  isSalesOrderProcessing,
  SALES_ORDER_ACTION,
  SALES_ORDER_ERROR_CODE,
  SALES_ORDER_MEMO_MAX_LENGTH,
} from '@/features/salesOrders/model/salesOrder.constants'
import {
  salesOrderReceiveFormSchema,
  type SalesOrderReceiveFormValues,
} from '@/features/salesOrders/model/salesOrderReceiveForm.schema'
import {
  useReceiveSalesOrder,
  useSalesOrderDetail,
} from '@/features/salesOrders/model/salesOrderQueries'
import { isApiError } from '@/shared/api/apiError'
import { useAuthStore } from '@/shared/auth/authStore'
import { ROUTES } from '@/shared/constants/routes'
import { formatDateTime } from '@/shared/lib/format/date'
import { formatNumber } from '@/shared/lib/format/number'
import { toast } from '@/shared/ui'

export type BranchSalesOrderReceiveRow = {
  key: number
  itemName: string
  itemSku: string
  unit: string
  // 도착 수량 = 승인(주문) 수량 전량
  quantityText: string
}

const DATE_FORMAT = 'YYYY-MM-DD'
const SUBMIT_ERROR_FALLBACK = '도착 확인을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'

export function useBranchSalesOrderReceiveViewModel() {
  // 1. 훅
  const navigate = useNavigate()
  const { salesOrderId: idParam = '' } = useParams()
  // 숫자가 아니면 0 → 서버 404 → 본문 404 화면 (useSalesOrderDetail의 throwOnError)
  const salesOrderId = /^[1-9]\d*$/.test(idParam) ? Number(idParam) : 0
  const userName = useAuthStore((state) => state.user?.name ?? '')
  const today = dayjs().format(DATE_FORMAT)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const detail = useSalesOrderDetail(salesOrderId)
  const receiveOrder = useReceiveSalesOrder()
  const form = useForm<SalesOrderReceiveFormValues>({
    resolver: zodResolver(salesOrderReceiveFormSchema),
    // 도착 일자 기본값은 오늘
    defaultValues: { arrivalDate: today, arrivalMemo: '' },
  })
  const { control, formState, register, setError, getValues } = form
  const memo = useWatch({ control, name: 'arrivalMemo' }) ?? ''

  // 2. 계산값
  const order = detail.data
  const isBusy = receiveOrder.isPending
  // 서버가 RECEIVE를 허용한 주문만 (APPROVED + 내 지점)
  const canReceive = order?.actions.includes(SALES_ORDER_ACTION.RECEIVE) ?? false
  // 도착 일자: 본사 출고(승인)일부터 오늘까지
  const arrivalMin = order?.approvedAt ? dayjs(order.approvedAt).format(DATE_FORMAT) : today
  const detailHref = ROUTES.branchOrderDetail(String(salesOrderId))

  // 3. 동작
  const handleSubmitError = (error: Error) => {
    if (!isApiError(error)) {
      setSubmitError(SUBMIT_ERROR_FALLBACK)
      return
    }
    if (error.code === SALES_ORDER_ERROR_CODE.INVALID_ARRIVAL_DATE) {
      setError('arrivalDate', { message: error.message }, { shouldFocus: true })
      return
    }
    // 409(이미 처리됨 · 다른 사람이 먼저 변경)는 Query 훅이 상세를 다시 받아 이 화면이 '처리할 수 없음'으로 바뀐다
    // 503(재고 반영 실패)은 같은 요청으로 다시 시도하면 된다
    setSubmitError(error.message || SUBMIT_ERROR_FALLBACK)
  }

  // 1단계: 폼 검증 + 날짜 범위 → 통과하면 확인 창
  const requestSubmit = form.handleSubmit((values) => {
    if (values.arrivalDate < arrivalMin || values.arrivalDate > today) {
      setError(
        'arrivalDate',
        { message: '도착 일자는 본사 출고일부터 오늘까지 선택할 수 있습니다.' },
        { shouldFocus: true },
      )
      return
    }
    setSubmitError('')
    setIsConfirmOpen(true)
  })

  // 2단계: 확인 창에서 확정
  const confirmSubmit = () => {
    if (!order || isBusy) return
    const values = getValues()
    receiveOrder.mutate(
      {
        salesOrderId: order.id,
        request: {
          version: order.version,
          arrivalDate: values.arrivalDate,
          arrivalMemo: values.arrivalMemo.trim() || undefined,
        },
      },
      {
        // 상세 · 목록 · KPI · 재고는 Query 훅이 다시 받는다
        // 처리 중이면 접수만 알리고 상세로 간다 (완료와 실패는 상세가 자동 갱신하며 알린다)
        onSuccess: (summary) => {
          setIsConfirmOpen(false)
          toast.success(
            isSalesOrderProcessing(summary.status)
              ? `${summary.orderNumber} 도착 확인 요청을 접수했습니다`
              : `${summary.orderNumber} 도착 확인을 완료했습니다`,
          )
          void navigate(detailHref)
        },
        onError: (error) => {
          setIsConfirmOpen(false)
          handleSubmitError(error)
        },
      },
    )
  }

  return {
    // 상태 (404는 오류 화면이 처리)
    isLoading: detail.isPending,
    isError: detail.isError,
    errorMessage: isApiError(detail.error)
      ? detail.error.message
      : '발주 요청을 불러오지 못했습니다.',
    retry: () => void detail.refetch(),
    canReceive,
    detailHref,
    listHref: ROUTES.branchOrders,

    // 상단
    orderNumber: order?.orderNumber ?? '',
    status: order?.status,

    // 발주 요약
    approvedAtText: order?.approvedAt ? formatDateTime(order.approvedAt) : '—',
    shippingWarehouseName: order?.shippingWarehouseName || '—',
    branchName: order?.branchWarehouseName ?? '',

    // 도착 품목 (읽기 전용)
    rows: (order?.lines ?? []).map((line): BranchSalesOrderReceiveRow => ({
      key: line.lineNumber,
      itemName: line.itemName,
      itemSku: line.itemSku,
      unit: line.unit,
      quantityText: formatNumber(line.quantity),
    })),
    lineCountText: `${formatNumber(order?.lines.length ?? 0)} 라인`,
    totalLineText: formatNumber(order?.lines.length ?? 0),
    totalQuantityText: formatNumber(order?.totalQuantity ?? 0),

    // 도착 정보
    userName,
    arrivalField: register('arrivalDate'),
    arrivalMin,
    arrivalMax: today,
    arrivalError: formState.errors.arrivalDate?.message,
    memoField: register('arrivalMemo'),
    memoError: formState.errors.arrivalMemo?.message,
    memoCounter: `${memo.length}/${SALES_ORDER_MEMO_MAX_LENGTH}`,
    memoMaxLength: SALES_ORDER_MEMO_MAX_LENGTH,

    // 확정
    isBusy,
    submitError,
    requestSubmit,
    isConfirmOpen,
    confirmText: `${order?.branchWarehouseName ?? '지점'} 재고가 ${formatNumber(order?.totalQuantity ?? 0)}개 늘고 수령 상태로 바뀝니다. 확정 후에는 되돌릴 수 없습니다.`,
    confirmSubmit,
    cancelSubmit: () => {
      if (!isBusy) setIsConfirmOpen(false)
    },
  }
}
