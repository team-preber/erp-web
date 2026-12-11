import { StockAdjustModal } from '@/features/stocks/view/components/StockAdjustModal/StockAdjustModal'
import { StockDetailPanel } from '@/features/stocks/view/components/StockDetailPanel/StockDetailPanel'
import { StockFilterBar } from '@/features/stocks/view/components/StockFilterBar/StockFilterBar'
import { StockKpiCards } from '@/features/stocks/view/components/StockKpiCards/StockKpiCards'
import { StockTable } from '@/features/stocks/view/components/StockTable/StockTable'
import { useStockListViewModel } from '@/features/stocks/viewmodel/useStockListViewModel'
import { Badge, Button, ErrorState, Pagination } from '@/shared/ui'
import styles from './StockListPage.module.css'

export function StockListPage() {
  const vm = useStockListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>재고 조회</h1>
          <Badge tone="primary">{vm.scopeLabel}</Badge>
        </div>
      </div>

      <StockKpiCards cards={vm.kpiCards} onToggleFilter={vm.toggleKpiFilter} />

      <StockFilterBar
        keyword={vm.keywordDraft}
        warehouse={vm.warehouse}
        warehouseOptions={vm.warehouseOptions}
        warehouseNote={vm.warehouseNote}
        isWarehouseLoading={vm.isWarehouseLoading}
        isWarehouseError={vm.isWarehouseError}
        status={vm.status}
        statusOptions={vm.statusOptions}
        sort={vm.sortValue}
        sortOptions={vm.sortOptions}
        isSearching={vm.isSearching}
        onKeywordChange={vm.changeKeywordDraft}
        onSearch={vm.search}
        onWarehouseChange={vm.changeWarehouse}
        onStatusChange={vm.changeStatus}
        onSortChange={vm.changeSortOption}
        onReset={vm.reset}
      />

      <div className={styles.body}>
        <section className={styles.listCard} aria-label="재고 목록">
          <div className={styles.listHead}>
            <span>
              전체 <strong className={styles.count}>{vm.totalText}</strong>건 중 {vm.rangeText}
            </span>
            <span className={styles.hint}>열 제목을 눌러 정렬</span>
          </div>

          {vm.isError && <ErrorState message={vm.errorMessage} onRetry={vm.retry} />}
          {vm.isEmpty && (
            <div className={styles.empty}>
              <p>검색 결과가 없습니다</p>
              <Button type="button" variant="secondary" onClick={vm.reset}>
                필터 초기화
              </Button>
            </div>
          )}
          {!vm.isError && !vm.isEmpty && (
            <StockTable
              rows={vm.rows}
              sortField={vm.sortField}
              sortDirection={vm.sortDirection}
              selectedStockId={vm.selectedStockId}
              isLoading={vm.isLoading}
              onSortChange={vm.toggleSort}
              onSelect={vm.selectRow}
            />
          )}

          {vm.totalPages > 0 && (
            <div className={styles.listFooter}>
              <Pagination
                page={vm.currentPage}
                totalPages={vm.totalPages}
                onPageChange={vm.goToPage}
              />
            </div>
          )}
        </section>

        {/* 부품이 바뀌면 새로 그려 지점 펼침 상태를 처음(접힘)으로 */}
        <StockDetailPanel
          key={vm.selectedItemId ?? 'none'}
          itemId={vm.selectedItemId}
          canAdjust={vm.canAdjust}
          onAdjust={vm.openAdjust}
        />
      </div>

      {vm.adjustTarget && <StockAdjustModal target={vm.adjustTarget} onClose={vm.closeAdjust} />}
    </div>
  )
}
