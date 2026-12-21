import clsx from 'clsx'
import { Minus, Plus, X } from 'lucide-react'
import type { FieldOutboundRow } from '@/features/stocks/viewmodel/useFieldOutboundViewModel'
import styles from './FieldOutboundLineTable.module.css'

type FieldOutboundLineTableProps = {
  rows: readonly FieldOutboundRow[]
  linesError: string
  hasStaleLines: boolean
  itemCountText: string
  totalQuantityText: string
  totalAmountText: string
  isBusy: boolean
  onQuantityChange: (itemId: number, value: string) => void
  onQuantityBlur: (itemId: number) => void
  onStep: (itemId: number, delta: 1 | -1) => void
  onRemove: (itemId: number) => void
  onRefreshStale: () => void
}

// 출고 품목 표. 수량은 − · + 버튼이나 직접 입력, 표 아래 합계 줄은 열에 맞춰 놓는다
export function FieldOutboundLineTable({
  rows,
  linesError,
  hasStaleLines,
  itemCountText,
  totalQuantityText,
  totalAmountText,
  isBusy,
  onQuantityChange,
  onQuantityBlur,
  onStep,
  onRemove,
  onRefreshStale,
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
        {/* 재고 충돌 뒤 현재고를 다시 받지 못한 품목이 있을 때 */}
        {hasStaleLines && (
          <span className={styles.staleNotice} role="alert">
            현재고를 불러오지 못한 품목이 있습니다
            <button
              type="button"
              className={styles.refreshButton}
              disabled={isBusy}
              onClick={onRefreshStale}
            >
              다시 불러오기
            </button>
          </span>
        )}
      </div>

      {/* 품목이 많아지면 페이지가 아니라 이 영역만 스크롤 (머리글 · 합계 줄 고정) */}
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
                출고 수량 *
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
                <td className={clsx(styles.td, styles.cellLine, styles.unit)}>{row.unit}</td>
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
                    <input
                      aria-label={`${row.name} 출고 수량`}
                      aria-invalid={Boolean(row.error)}
                      // 줄 높이가 바뀌지 않게 문구는 칸 아래에 쓰지 않고, 칸을 빨갛게 + 마우스를 올리면 보이게
                      title={row.error || undefined}
                      className={clsx(styles.quantity, row.error && styles.quantityInvalid)}
                      inputMode="numeric"
                      maxLength={7}
                      value={row.quantityText}
                      disabled={isBusy}
                      // 숫자만 받는다 (붙여 넣은 글자 · 소수점 제거)
                      onChange={(event) =>
                        onQuantityChange(row.itemId, event.target.value.replace(/\D/g, ''))
                      }
                      onBlur={() => onQuantityBlur(row.itemId)}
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
                </td>
                <td className={clsx(styles.td, styles.right)}>
                  <span className={clsx(styles.after, styles[row.afterTone])}>
                    {row.afterQuantityText}
                  </span>
                  <span className={clsx(styles.afterNote, styles[row.afterTone])}>
                    {row.afterNoteText}
                  </span>
                </td>
                <td className={clsx(styles.td, styles.cellLine, styles.right, styles.amount)}>
                  {row.amountText}
                </td>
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
          {rows.length > 0 && (
            <tfoot>
              <tr>
                <td className={styles.foot}>
                  총 품목 <strong className={styles.totalValue}>{itemCountText}</strong>종
                </td>
                <td className={styles.foot} />
                <td className={styles.foot} />
                <td className={styles.foot} />
                <td className={clsx(styles.foot, styles.center)}>
                  합계 <strong className={styles.totalValue}>{totalQuantityText}</strong>
                </td>
                <td colSpan={2} className={clsx(styles.foot, styles.right)}>
                  출고 금액 <strong className={styles.totalAmount}>{totalAmountText}</strong>
                </td>
                <td className={styles.foot} />
              </tr>
            </tfoot>
          )}
        </table>
        {rows.length === 0 && (
          <p className={styles.empty}>
            바코드를 스캔하거나 부품코드를 입력하면 여기에 추가됩니다. (출고 등록에는 1품목 이상
            필요)
          </p>
        )}
      </div>
    </section>
  )
}
