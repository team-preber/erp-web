import { useState } from 'react'
import {
  isSalesOrderProcessing,
  SALES_ORDER_ERROR_CODE,
} from '@/features/salesOrders/model/salesOrder.constants'
import type { SalesOrderDetail } from '@/features/salesOrders/model/salesOrder.types'
import { useApproveSalesOrder } from '@/features/salesOrders/model/salesOrderQueries'
import { isApiError } from '@/shared/api/apiError'
import { formatNumber } from '@/shared/lib/format/number'
import { toast } from '@/shared/ui'

type UseSalesOrderApproveModalViewModelParams = {
  order: SalesOrderDetail
  onClose: () => void
}

// 서버 오류 errors[].field = "lines[1].quantity" → 라인 순서
function toLineIndex(field: string): number {
  const match = /^lines\[(\d+)\]/.exec(field)
  return match ? Number(match[1]) : -1
}

// 승인 = 출고. 요청 수량 그대로 출고 창고 재고를 차감한다 (부분 승인 없음)
export function useSalesOrderApproveModalViewModel({
  order,
  onClose,
}: UseSalesOrderApproveModalViewModelParams) {
  // 1. 훅
  const approveOrder = useApproveSalesOrder()
  // 서버가 재고 부족으로 거절한 라인 (모달 안에 보여 준다)
  const [shortLines, setShortLines] = useState<string[]>([])
  const [errorMessage, setErrorMessage] = useState('')

  // 2. 계산값
  const isBusy = approveOrder.isPending

  // 3. 동작
  const submit = () => {
    if (isBusy) return
    setShortLines([])
    setErrorMessage('')
    approveOrder.mutate(
      { salesOrderId: order.id, request: { version: order.version } },
      {
        // 응답 코드가 아니라 상태로 판단한다. 처리 중이면 접수만 알리고, 완료와 실패는 상세가 알린다
        onSuccess: (summary) => {
          toast.success(
            isSalesOrderProcessing(summary.status)
              ? `${summary.orderNumber} 승인 요청을 접수했습니다`
              : `${summary.orderNumber} 승인 완료, 출고 창고 재고를 차감했습니다`,
          )
          onClose()
        },
        onError: (error) => {
          if (!isApiError(error)) {
            setErrorMessage('승인하지 못했습니다. 잠시 후 다시 시도하세요.')
            return
          }
          // 재고 부족: 모달을 열어 둔 채 부족 라인을 보여 준다 (상세 가용 재고도 새로 받는다)
          if (error.code === SALES_ORDER_ERROR_CODE.INSUFFICIENT_STOCK) {
            setShortLines(
              error.fieldErrors.map(({ field, message }) => {
                const line = order.lines[toLineIndex(field)]
                return line ? `${line.itemName} (${line.itemSku}): ${message}` : message
              }),
            )
            setErrorMessage(error.message)
            return
          }
          // 재고 반영 결과를 모름: 같은 요청으로 다시 시도해도 두 번 빠지지 않는다
          if (error.status === 503) {
            setErrorMessage(`${error.message} 같은 요청으로 다시 시도할 수 있습니다.`)
            return
          }
          // 이미 처리됐거나 다른 사람이 먼저 바꿈(409), 없는 주문(404): 상세를 새로 받는다
          toast.error(error.message)
          onClose()
        },
      },
    )
  }

  return {
    orderNumber: order.orderNumber,
    branchName: order.branchWarehouseName,
    shippingWarehouseName: order.shippingWarehouseName,
    lineCountText: `${formatNumber(order.lines.length)}건`,
    totalQuantityText: `${formatNumber(order.totalQuantity)}개`,
    shortLines,
    errorMessage,
    isBusy,
    submit,
    requestClose: () => {
      if (!isBusy) onClose()
    },
  }
}
