import clsx from 'clsx'
import { Minus, Plus, X } from 'lucide-react'
import type { FieldOutboundRow } from '@/features/stocks/viewmodel/useFieldOutboundViewModel'
import { InputBox } from '@/shared/ui'
import styles from './FieldOutboundLineTable.module.css'

type FieldOutboundLineTableProps = {
  rows: readonly FieldOutboundRow[]
  linesError: string
  itemCountText: string
  totalQuantityText: string
  totalAmountText: string
  isBusy: boolean
  onQuantityChange: (itemId: number, value: string) => void
  onStep: (itemId: number, delta: 1 | -1) => void
  onRemove: (itemId: number) => void
}

// 출고 품목 표. 수량은 − · + 버튼이나 직접 입력, 표 아래에 합계
export function FieldOutboundLineTable({
  rows,
  linesError,
  itemCountText,
  totalQuantityText,
  totalAmountText,
  isBusy,
  onQuantityChange,
  onStep,
  onRemove,
}: FieldOutboundLineTableProps) {
  return (
    <section className={styles.card} aria-labelledby="so7-lines">
      <div className={styles.cardHeader}>
        <h2 id="so7-lines" className={styles.cardTitle}>
          출고 품목
        </h2>
        {linesError && (
          <span className={styles.linesError} role="alert">
            {linesError}
          </span>
        )}
      </div>

      {/* 품목이 많아지면 페이지가 아니라 이 영역만 스크롤 (머리글 고정) */}
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.th}>
                부품
              </th>
              <th scope="col" className={clsx(styles.th, styles.colUnit)}>
                단위
              </th>
              <th scope="col" className={clsx(styles.th, styles.colNumber, styles.right)}>
                현재고
              </th>
              <th scope="col" className={clsx(styles.th, styles.colNumber, styles.right)}>
                안전재고
              </th>
              <th scope="col" className={clsx(styles.th, styles.colQuantity, styles.center)}>
                출고 수량 <span className={styles.required}>*</span>
              </th>
              <th scope="col" className={clsx(styles.th, styles.colAfter, styles.right)}>
                출고 후 재고
              </th>
              <th scope="col" className={clsx(styles.th, styles.colAmount, styles.right)}>
                금액
              </th>
              <th scope="col" className={clsx(styles.th, styles.colRemove)}>
                <span className={styles.srOnly}>삭제</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.itemId} className={clsx(row.afterTone === 'over' && styles.overRow)}>
                <td className={styles.td}>
                  <span className={styles.itemName} title={row.name}>
                    {row.name}
                  </span>
                  <span className={styles.itemSku}>{row.sku}</span>
                </td>
                <td className={clsx(styles.td, styles.cellLine, styles.muted)}>{row.unit}</td>
                <td className={clsx(styles.td, styles.cellLine, styles.right, styles.strong)}>
                  {row.currentQuantityText}
                </td>
                <td className={clsx(styles.td, styles.cellLine, styles.right, styles.muted)}>
                  {row.safetyQuantityText}
                </td>
                <td className={styles.td}>
                  <div className={styles.stepper}>
                    <button
                      type="button"
                      className={styles.stepButton}
                      aria-label={`${row.name} 수량 1 감소`}
                      disabled={!row.canDecrease}
                      onClick={() => onStep(row.itemId, -1)}
                    >
                      <Minus aria-hidden />
                    </button>
                    <InputBox
                      aria-label={`${row.name} 출고 수량`}
                      className={styles.quantity}
                      inputMode="numeric"
                      align="right"
                      maxLength={7}
                      value={row.quantityText}
                      isInvalid={Boolean(row.error)}
                      disabled={isBusy}
                      // 숫자만 받는다 (붙여 넣은 글자 · 소수점 제거)
                      onChange={(event) =>
                        onQuantityChange(row.itemId, event.target.value.replace(/\D/g, ''))
                      }
                    />
                    <button
                      type="button"
                      className={styles.stepButton}
                      aria-label={`${row.name} 수량 1 증가`}
                      disabled={!row.canIncrease}
                      onClick={() => onStep(row.itemId, 1)}
                    >
                      <Plus aria-hidden />
                    </button>
                  </div>
                  {row.error && <p className={styles.cellError}>{row.error}</p>}
                </td>
                <td className={clsx(styles.td, styles.right)}>
                  <span className={clsx(styles.after, styles[row.afterTone])}>
                    {row.afterQuantityText}
                  </span>
                  <span className={clsx(styles.afterNote, styles[row.afterTone])}>
                    {row.afterNoteText}
                  </span>
                </td>
                <td className={clsx(styles.td, styles.cellLine, styles.right)}>{row.amountText}</td>
                <td className={clsx(styles.td, styles.center)}>
                  <button
                    type="button"
                    className={styles.removeButton}
                    aria-label={`${row.name} 삭제`}
                    disabled={isBusy}
                    onClick={() => onRemove(row.itemId)}
                  >
                    <X aria-hidden />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className={styles.empty}>
            바코드를 스캔하거나 부품코드를 입력하면 여기에 추가됩니다. (출고 등록에는 1품목 이상
            필요)
          </p>
        )}
      </div>

      {rows.length > 0 && (
        <div className={styles.totals}>
          <span>
            총 품목 <strong className={styles.totalValue}>{itemCountText}</strong>종
          </span>
          <span>
            합계 <strong className={styles.totalValue}>{totalQuantityText}</strong>
          </span>
          <span className={styles.totalAmount}>
            출고 금액 <strong className={styles.totalValue}>{totalAmountText}</strong>
          </span>
        </div>
      )}
    </section>
  )
}
