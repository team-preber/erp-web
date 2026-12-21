import clsx from 'clsx'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { StockToneBadge } from '@/features/stocks/view/components/StockToneBadge/StockToneBadge'
import { useStockMovementDetailViewModel } from '@/features/stocks/viewmodel/useStockMovementDetailViewModel'
import { Button, ErrorState, Modal } from '@/shared/ui'
import styles from './StockMovementDetailModal.module.css'

type StockMovementDetailModalProps = {
  movementId: number
  onClose: () => void
}

// 이름표 + 값 한 줄
function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{children}</dd>
    </>
  )
}

// 재고 이동 상세. 현장 출고 / 재고 조정 / 일반 입고,출고 세 가지로 나뉜다
export function StockMovementDetailModal({ movementId, onClose }: StockMovementDetailModalProps) {
  const vm = useStockMovementDetailViewModel(movementId)

  return (
    <Modal
      isOpen
      size="sm"
      title={vm.isLoading || vm.isError ? '재고 이동 상세' : vm.title}
      onRequestClose={onClose}
      footer={
        <div className={styles.footerActions}>
          <Button type="button" variant="secondary" onClick={onClose}>
            닫기
          </Button>
        </div>
      }
    >
      {vm.isError ? (
        <ErrorState message={vm.errorMessage} onRetry={vm.retry} />
      ) : vm.isLoading ? (
        <div className={styles.body} aria-busy>
          <span className={clsx(styles.skeleton, styles.skeletonBox)} />
          <span className={styles.skeleton} />
          <span className={styles.skeleton} />
          <span className={styles.skeleton} />
        </div>
      ) : (
        <div className={styles.body}>
          <p className={styles.subtitle}>{vm.subtitle}</p>

          <div className={styles.summary}>
            <span className={styles.item}>
              <strong className={styles.itemName}>{vm.itemName}</strong>
              <span className={styles.itemSku}>{vm.itemSku}</span>
            </span>
            <strong
              className={clsx(styles.quantity, vm.isDecrease ? styles.decrease : styles.increase)}
            >
              {vm.quantityText} <span className={styles.unit}>{vm.unit}</span>
            </strong>
          </div>

          {vm.variant === 'fieldOutbound' && (
            <dl className={styles.info}>
              <InfoRow label="출고 일시">
                <span className={styles.numberText}>{vm.createdAtText}</span>
              </InfoRow>
              <InfoRow label="출고 창고">{vm.warehouseName}</InfoRow>
              <InfoRow label="사용 사유">
                <StockToneBadge kind="tone" tone={vm.fieldReasonTone} label={vm.reasonLabel} />
              </InfoRow>
              <InfoRow label="관련 작업번호">
                <span className={styles.mono}>{vm.referenceText}</span>
              </InfoRow>
              <InfoRow label="메모">
                <span className={styles.memoText}>{vm.memoText}</span>
              </InfoRow>
              <InfoRow label="처리자">{vm.actorText}</InfoRow>
              <InfoRow label="등록 방식">{vm.inputMethodText}</InfoRow>
              {vm.hasAmount && (
                <>
                  <InfoRow label="단가 (스냅샷)">
                    <span className={styles.numberText}>{vm.unitPriceText}</span>{' '}
                    <span className={styles.hint}>출고 시점 부품 마스터 단가</span>
                  </InfoRow>
                  <InfoRow label="출고 금액">
                    <strong className={styles.numberText}>{vm.totalAmountText}</strong>
                  </InfoRow>
                </>
              )}
            </dl>
          )}

          {vm.variant === 'adjust' && (
            <dl className={styles.info}>
              <InfoRow label="처리 일시">
                <span className={styles.numberText}>{vm.createdAtText}</span>
              </InfoRow>
              <InfoRow label="창고">{vm.warehouseName}</InfoRow>
              <InfoRow label="사유">
                <StockToneBadge kind="tone" tone="warning" label={vm.reasonLabel} />
              </InfoRow>
              {/* 조정 작업번호는 텍스트로만 */}
              <InfoRow label="작업번호">
                <span className={styles.mono}>{vm.referenceText}</span>
              </InfoRow>
              <InfoRow label="사유 메모">
                {/* 높이 고정, 넘치면 칸 안에서 스크롤 */}
                <div className={styles.memoBox} tabIndex={0} aria-label="사유 메모">
                  {vm.memoText}
                </div>
              </InfoRow>
              <InfoRow label="처리자">{vm.actorText}</InfoRow>
            </dl>
          )}

          {vm.variant === 'general' && (
            <dl className={styles.info}>
              <InfoRow label="일시">
                <span className={styles.numberText}>{vm.createdAtText}</span>
              </InfoRow>
              <InfoRow label="창고">{vm.warehouseName}</InfoRow>
              <InfoRow label="유형">{vm.typeLabel}</InfoRow>
              <InfoRow label="사유">{vm.reasonLabel}</InfoRow>
              <InfoRow label="작업번호">
                {vm.referenceHref ? (
                  // 원천 주문 화면으로 이동 (뒤로 가기로 목록 복귀)
                  <Link to={vm.referenceHref} className={clsx(styles.mono, styles.referenceLink)}>
                    {vm.referenceText}
                    <ChevronRight className={styles.linkIcon} aria-hidden />
                  </Link>
                ) : (
                  <span className={styles.mono}>{vm.referenceText}</span>
                )}
              </InfoRow>
              <InfoRow label="처리자">{vm.actorText}</InfoRow>
            </dl>
          )}

          <p className={styles.notice}>
            재고 이동 이력은 수정,삭제할 수 없습니다. 잘못 등록한 경우 재고 조정으로 보정합니다.
          </p>
        </div>
      )}
    </Modal>
  )
}
