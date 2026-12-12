import { StockMovementDetailModal } from '@/features/stocks/view/components/StockMovementDetailModal/StockMovementDetailModal'
import { StockMovementFilterBar } from '@/features/stocks/view/components/StockMovementFilterBar/StockMovementFilterBar'
import { StockMovementTable } from '@/features/stocks/view/components/StockMovementTable/StockMovementTable'
import { useStockMovementListViewModel } from '@/features/stocks/viewmodel/useStockMovementListViewModel'
import { Badge, Button, ErrorState, Pagination, Select } from '@/shared/ui'
import styles from './StockMovementListPage.module.css'

export function StockMovementListPage() {
  const vm = useStockMovementListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>재고 이력</h1>
        <Badge tone="primary">{vm.scopeLabel}</Badge>
      </div>

      <StockMovementFilterBar
        keyword={vm.keywordDraft}
        itemSku={vm.itemSku}
        warehouse={vm.warehouse}
        warehouseOptions={vm.warehouseOptions}
        warehouseNote={vm.warehouseNote}
        isWarehouseLoading={vm.isWarehouseLoading}
        isWarehouseError={vm.isWarehouseError}
        type={vm.type}
        typeOptions={vm.typeOptions}
        from={vm.from}
        to={vm.to}
        isRangeReversed={vm.isRangeReversed}
        rangeNotice={vm.rangeNotice}
        isSearching={vm.isSearching}
        onKeywordChange={vm.changeKeywordDraft}
        onSearch={vm.search}
        onClearItemSku={vm.clearItemSku}
        onWarehouseChange={vm.changeWarehouse}
        onTypeChange={vm.changeType}
        onFromChange={vm.changeFrom}
        onToChange={vm.changeTo}
        onReset={vm.reset}
      />

      <section className={styles.listCard} aria-label="이력 목록">
        <div className={styles.listHead}>
          <span>
            {vm.periodText}, 총 <strong className={styles.count}>{vm.totalText}</strong>건
          </span>
          <span className={styles.hint}>행을 누르면 상세(처리자 포함)가 열립니다</span>
        </div>

        <div className={styles.scroll}>
          {vm.isRangeReversed && (
            <p className={styles.blocked}>시작일이 종료일보다 늦어 조회할 수 없습니다.</p>
          )}
          {vm.isError && <ErrorState message={vm.errorMessage} onRetry={vm.retry} />}
          {vm.isEmpty && (
            <div className={styles.empty}>
              <p>조건에 맞는 이력이 없습니다</p>
              <Button type="button" variant="secondary" onClick={vm.reset}>
                필터 초기화
              </Button>
            </div>
          )}
          {!vm.isRangeReversed && !vm.isError && !vm.isEmpty && (
            <StockMovementTable
              items={vm.items}
              sortField={vm.sortField}
              sortDirection={vm.sortDirection}
              isLoading={vm.isLoading}
              onSortChange={vm.toggleSort}
              onOpenDetail={vm.openDetail}
            />
          )}
        </div>

        <div className={styles.listFooter}>
          <span className={styles.pageSizeLabel}>페이지당</span>
          <Select
            aria-label="페이지 크기"
            className={styles.pageSize}
            options={vm.pageSizeOptions}
            value={vm.pageSize}
            onValueChange={vm.changePageSize}
          />
          {vm.totalPages > 0 && (
            <div className={styles.pagination}>
              <Pagination
                page={vm.currentPage}
                totalPages={vm.totalPages}
                onPageChange={vm.goToPage}
              />
            </div>
          )}
        </div>
      </section>

      {vm.detailId !== null && (
        <StockMovementDetailModal movementId={vm.detailId} onClose={vm.closeDetail} />
      )}
    </div>
  )
}
