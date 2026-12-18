import clsx from 'clsx'
import { Search, X } from 'lucide-react'
import { Link } from 'react-router'
import { PartPicker } from '@/features/items'
import { useBranchSalesOrderCreateViewModel } from '@/features/salesOrders/viewmodel/useBranchSalesOrderCreateViewModel'
import { Button, ConfirmDialog, FormField, InputBox, TextArea } from '@/shared/ui'
import styles from './BranchSalesOrderCreatePage.module.css'

// SO-05 발주 요청 등록 (지점). 요청 지점 = 내 지점 창고, 임시저장 없이 바로 REQUESTED
export function BranchSalesOrderCreatePage() {
  const vm = useBranchSalesOrderCreateViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <nav className={styles.breadcrumb} aria-label="경로">
            <Link to={vm.listHref} className={styles.breadcrumbLink}>
              내 지점 발주 요청
            </Link>
            <span aria-hidden>›</span>
            <span>신규 등록</span>
          </nav>
          <h1 className={styles.title}>발주 요청 등록</h1>
        </div>
        <span className={styles.owner}>
          요청자, {vm.userName} / {vm.branchName}
        </span>
      </div>

      <section className={styles.card} aria-labelledby="so-create-info">
        <div className={styles.cardHeader}>
          <h2 id="so-create-info" className={styles.cardTitle}>
            요청 정보
          </h2>
        </div>
        <div className={styles.infoGrid}>
          <FormField label="요청 지점" htmlFor="so-create-branch">
            <InputBox id="so-create-branch" value={vm.branchName} readOnly />
          </FormField>
          <FormField
            label="도착 희망일"
            htmlFor="so-create-arrival"
            isRequired
            error={vm.arrivalError}
          >
            <InputBox
              id="so-create-arrival"
              type="date"
              className={styles.dateBox}
              // 달력 아이콘뿐 아니라 칸 어디를 눌러도 달력을 연다
              onClick={(event) => event.currentTarget.showPicker()}
              min={vm.arrivalMin}
              max={vm.arrivalMax}
              isInvalid={Boolean(vm.arrivalError)}
              disabled={vm.isBusy}
              {...vm.arrivalField}
            />
          </FormField>
          <FormField
            className={styles.memoField}
            label="메모"
            htmlFor="so-create-memo"
            labelNote="(선택)"
            error={vm.memoError}
            counter={vm.memoCounter}
          >
            <TextArea
              id="so-create-memo"
              className={styles.memo}
              maxLength={vm.memoMaxLength}
              placeholder="요청 사유, 우선 출고 사항 등을 본사에 전달"
              isInvalid={Boolean(vm.memoError)}
              disabled={vm.isBusy}
              {...vm.memoField}
            />
          </FormField>
        </div>
      </section>

      <section className={clsx(styles.card, styles.linesCard)} aria-labelledby="so-create-lines">
        <div className={styles.cardHeader}>
          <div className={styles.cardTitleGroup}>
            <h2 id="so-create-lines" className={styles.cardTitle}>
              요청 품목
            </h2>
            <span className={styles.countBadge}>{vm.lineCountText}</span>
            {vm.linesError && (
              <span className={styles.linesError} role="alert">
                {vm.linesError}
              </span>
            )}
          </div>
          <Button
            type="button"
            variant="secondary"
            disabled={vm.isAddDisabled}
            onClick={vm.openAddPicker}
          >
            <Search className={styles.buttonIcon} aria-hidden />
            부품 검색, 라인 추가
          </Button>
        </div>

        {/* 라인이 많아지면 페이지가 아니라 이 영역만 스크롤 (머리글 고정) */}
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col" className={styles.th}>
                  부품 <span className={styles.required}>*</span>
                </th>
                <th scope="col" className={clsx(styles.th, styles.colUnit)}>
                  단위
                </th>
                <th scope="col" className={clsx(styles.th, styles.colInput, styles.right)}>
                  요청 수량 <span className={styles.required}>*</span>
                </th>
                <th scope="col" className={clsx(styles.th, styles.colStock, styles.right)}>
                  현재고
                </th>
                <th scope="col" className={clsx(styles.th, styles.colStock, styles.right)}>
                  안전재고
                </th>
                <th scope="col" className={clsx(styles.th, styles.colUrgent)}>
                  긴급
                </th>
                <th scope="col" className={clsx(styles.th, styles.colRemove)}>
                  <span className={styles.srOnly}>삭제</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {vm.rows.map((row, index) => (
                <tr key={row.key}>
                  <td className={styles.td}>
                    <div className={clsx(styles.part, row.itemError && styles.partInvalid)}>
                      <span className={styles.partText}>
                        <span className={styles.itemName}>{row.itemName}</span>
                        <span className={styles.itemSku}>{row.itemSku}</span>
                      </span>
                      <button
                        type="button"
                        className={styles.changeButton}
                        disabled={vm.isBusy}
                        onClick={() => vm.openChangePicker(index)}
                      >
                        <Search className={styles.changeIcon} aria-hidden />
                        변경
                      </button>
                    </div>
                    {row.itemError && <p className={styles.cellError}>{row.itemError}</p>}
                  </td>
                  <td className={clsx(styles.td, styles.muted)}>{row.unit}</td>
                  <td className={styles.td}>
                    <InputBox
                      aria-label={`${row.itemName} 요청 수량`}
                      inputMode="numeric"
                      align="right"
                      maxLength={9}
                      value={row.quantity}
                      isInvalid={Boolean(row.quantityError)}
                      disabled={vm.isBusy}
                      onChange={(event) => vm.changeQuantity(index, event.target.value)}
                    />
                    {row.quantityError && <p className={styles.cellError}>{row.quantityError}</p>}
                  </td>
                  <td className={clsx(styles.td, styles.right)}>
                    <span className={clsx(styles.strong, row.isStockShort && styles.danger)}>
                      {row.stockText}
                    </span>
                  </td>
                  <td className={clsx(styles.td, styles.right, styles.muted)}>{row.safetyText}</td>
                  <td className={styles.td}>
                    <label className={clsx(styles.urgent, row.isUrgent && styles.urgentOn)}>
                      <input
                        type="checkbox"
                        className={styles.urgentCheck}
                        checked={row.isUrgent}
                        disabled={vm.isBusy}
                        onChange={() => vm.toggleUrgent(index)}
                      />
                      긴급
                    </label>
                  </td>
                  <td className={clsx(styles.td, styles.center)}>
                    <button
                      type="button"
                      className={styles.removeButton}
                      aria-label={`${row.itemName} 삭제`}
                      disabled={vm.isBusy}
                      onClick={() => vm.removeLine(index)}
                    >
                      <X aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {vm.rows.length === 0 && (
            <p className={styles.empty}>
              '부품 검색, 라인 추가'로 요청할 부품을 추가하세요. (요청 제출에는 1라인 이상 필요)
            </p>
          )}
        </div>

        <div className={styles.totals}>
          <span>
            총 품목 수 <strong className={styles.totalValue}>{vm.totalLineText}</strong>종
          </span>
          <span>
            요청 합계 <strong className={styles.totalValue}>{vm.totalQuantityText}</strong>
          </span>
          <span>
            긴급 라인 <strong className={styles.urgentCount}>{vm.urgentCountText}</strong>건
          </span>
        </div>
      </section>

      <div className={styles.actionBar}>
        {vm.submitError && (
          <p className={styles.submitError} role="alert">
            {vm.submitError}
          </p>
        )}
        <div className={styles.actionButtons}>
          <Link to={vm.listHref} className={styles.cancelLink}>
            취소
          </Link>
          <Button type="button" size="lg" isLoading={vm.isBusy} onClick={vm.requestSubmit}>
            요청 제출
          </Button>
        </div>
      </div>

      {vm.picker && (
        <PartPicker
          mode={vm.picker.mode}
          excludeItemIds={vm.picker.excludeItemIds}
          onPick={vm.pickItems}
          onClose={vm.closePicker}
        />
      )}

      <ConfirmDialog
        isOpen={vm.isConfirmOpen}
        title="발주 요청 제출"
        description={vm.confirmText}
        confirmLabel="제출"
        isPending={vm.isBusy}
        onConfirm={vm.confirmSubmit}
        onClose={vm.cancelSubmit}
      />
      <ConfirmDialog
        isOpen={vm.isLeaveOpen}
        title="작성 중인 내용이 사라집니다"
        description="페이지를 나가면 입력한 내용이 저장되지 않습니다."
        confirmLabel="나가기"
        cancelLabel="계속 작성"
        tone="danger"
        onConfirm={vm.confirmLeave}
        onClose={vm.cancelLeave}
      />
    </div>
  )
}
