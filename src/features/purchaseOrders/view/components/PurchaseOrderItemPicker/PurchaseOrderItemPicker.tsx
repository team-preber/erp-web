import clsx from 'clsx'
import { Search } from 'lucide-react'
import type { FormEvent, UIEvent } from 'react'
import type { PurchaseOrderItemOption } from '@/features/purchaseOrders/model/purchaseOrder.types'
import {
  usePurchaseOrderItemPickerViewModel,
  type PurchaseOrderPickerMode,
} from '@/features/purchaseOrders/viewmodel/usePurchaseOrderItemPickerViewModel'
import { Button, ErrorState, Modal, Select } from '@/shared/ui'
import styles from './PurchaseOrderItemPicker.module.css'

type PurchaseOrderItemPickerProps = {
  warehouseId: number
  mode: PurchaseOrderPickerMode
  excludeItemIds: readonly number[]
  onPick: (options: PurchaseOrderItemOption[]) => void
  onClose: () => void
}

const LOAD_MORE_THRESHOLD = 40

// 부품 검색 모달 (선택한 납품 창고의 현재고,안전재고,부족한 순)
export function PurchaseOrderItemPicker(props: PurchaseOrderItemPickerProps) {
  const vm = usePurchaseOrderItemPickerViewModel(props)

  // 3. 핸들러
  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    vm.search()
  }

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const element = event.currentTarget
    if (element.scrollTop + element.clientHeight >= element.scrollHeight - LOAD_MORE_THRESHOLD) {
      vm.loadNextPage()
    }
  }

  // 5. JSX
  return (
    <Modal
      isOpen
      size="xl"
      title={vm.title}
      titleAside={<span className={styles.hint}>{vm.modeHint}</span>}
      onRequestClose={vm.close}
      footer={
        <div className={styles.footer}>
          <span className={styles.selected}>
            선택 <strong className={styles.selectedCount}>{vm.selectedCount}</strong>개
          </span>
          <span className={styles.selectedNames}>{vm.selectedNames}</span>
          <div className={styles.footerActions}>
            <Button type="button" variant="secondary" size="lg" onClick={vm.close}>
              취소
            </Button>
            <Button type="button" size="lg" disabled={vm.isConfirmDisabled} onClick={vm.confirm}>
              {vm.confirmLabel}
            </Button>
          </div>
        </div>
      }
    >
      <div className={styles.body}>
        <form className={styles.searchRow} onSubmit={handleSearch}>
          <div className={styles.searchBox}>
            <Search className={styles.searchIcon} aria-hidden />
            <input
              type="search"
              className={styles.searchInput}
              aria-label="부품명 또는 부품 코드 검색"
              placeholder="부품명 또는 부품 코드 (예: 브레이크, BRK-PAD)"
              maxLength={vm.keywordMaxLength}
              value={vm.keywordDraft}
              onChange={(event) => vm.changeKeywordDraft(event.target.value)}
            />
          </div>
          <Button type="submit">검색</Button>
          <Select
            aria-label="대분류"
            className={styles.category}
            options={vm.rootCategoryOptions}
            value={vm.rootCategory}
            onValueChange={vm.changeRootCategory}
          />
          <Select
            aria-label="중분류"
            className={styles.category}
            options={vm.childCategoryOptions}
            value={vm.childCategory}
            onValueChange={vm.changeChildCategory}
            disabled={vm.isChildCategoryDisabled}
          />
        </form>

        <div className={styles.summary}>
          <span>
            검색 결과 <strong className={styles.count}>{vm.totalCountText}</strong>건 (활성 부품)
          </span>
          <label className={styles.shortage}>
            <input
              type="checkbox"
              className={styles.shortageCheck}
              checked={vm.isShortageOnly}
              onChange={vm.toggleShortageOnly}
            />
            부족 재고만 <span className={styles.shortageCount}>{vm.shortageCountText}건</span>
          </label>
          <span className={styles.note}>
            현재고 / 안전재고 = 선택한 납품 창고 기준, 단가 = 부품 마스터 단가
          </span>
        </div>

        <div className={styles.scroll} onScroll={handleScroll}>
          {vm.isError ? (
            <ErrorState message={vm.errorMessage} onRetry={vm.retry} />
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col" className={clsx(styles.th, styles.colCheck)}>
                    <span className={styles.srOnly}>선택</span>
                  </th>
                  <th scope="col" className={clsx(styles.th, styles.colSku)}>
                    부품 코드
                  </th>
                  <th scope="col" className={styles.th}>
                    부품명
                  </th>
                  <th scope="col" className={clsx(styles.th, styles.colCategory)}>
                    분류
                  </th>
                  <th scope="col" className={clsx(styles.th, styles.colUnit)}>
                    단위
                  </th>
                  <th
                    scope="col"
                    className={clsx(styles.th, styles.colStock, styles.right)}
                    aria-sort={vm.sortAria}
                  >
                    <button type="button" className={styles.sortButton} onClick={vm.toggleSort}>
                      현재고 / 안전
                      <span className={styles.sortLabel}>
                        {vm.sortAria === 'ascending' ? '▲' : '▼'} {vm.sortLabel}
                      </span>
                    </button>
                  </th>
                  <th scope="col" className={clsx(styles.th, styles.colPrice, styles.right)}>
                    기본 단가
                  </th>
                </tr>
              </thead>
              <tbody>
                {vm.rows.map((row) => (
                  <tr
                    key={row.itemId}
                    className={clsx(
                      styles.row,
                      row.isAdded && styles.rowAdded,
                      row.isSelected && styles.rowSelected,
                      !row.isAdded && !row.isSelected && row.isShortage && styles.rowShort,
                    )}
                    onClick={() => vm.toggleRow(row.itemId)}
                  >
                    <td className={clsx(styles.td, styles.checkCell)}>
                      <input
                        type={vm.isMulti ? 'checkbox' : 'radio'}
                        name="po-item-picker"
                        className={styles.check}
                        aria-label={`${row.sku} ${row.name}${row.isAdded ? ' (이미 추가됨)' : ''}`}
                        checked={row.isSelected || row.isAdded}
                        disabled={row.isAdded}
                        onClick={(event) => event.stopPropagation()}
                        onChange={() => vm.toggleRow(row.itemId)}
                      />
                    </td>
                    <td className={clsx(styles.td, styles.sku)}>{row.sku}</td>
                    <td className={clsx(styles.td, styles.ellipsis)}>
                      <span className={styles.name}>{row.name}</span>
                      {row.isAdded && <span className={styles.addedTag}>추가됨</span>}
                    </td>
                    <td className={clsx(styles.td, styles.ellipsis, styles.muted)}>
                      {row.categoryText}
                    </td>
                    <td className={clsx(styles.td, styles.muted)}>{row.unit}</td>
                    <td
                      className={clsx(
                        styles.td,
                        styles.right,
                        styles.stock,
                        row.isShortage && styles.danger,
                      )}
                    >
                      {row.stockText}
                    </td>
                    <td className={clsx(styles.td, styles.right, styles.muted)}>{row.priceText}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {vm.isLoading && <p className={styles.message}>불러오는 중…</p>}
          {vm.isEmpty && (
            <p className={styles.message}>
              검색 결과가 없습니다. 검색어나 분류를 바꿔 보세요.
              <br />
              찾는 부품이 없으면 부품 마스터 등록을 요청하세요.
            </p>
          )}
          {!vm.isLoading && !vm.isEmpty && !vm.isError && (
            <p className={styles.more}>{vm.isFetchingNextPage ? '불러오는 중…' : vm.moreText}</p>
          )}
        </div>
      </div>
    </Modal>
  )
}
