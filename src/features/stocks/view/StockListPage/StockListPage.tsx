import { StockAdjustModal } from '@/features/stocks/view/components/StockAdjustModal/StockAdjustModal'
import { StockDetailPanel } from '@/features/stocks/view/components/StockDetailPanel/StockDetailPanel'
import { StockFilterBar } from '@/features/stocks/view/components/StockFilterBar/StockFilterBar'
import { StockKpiCards } from '@/features/stocks/view/components/StockKpiCards/StockKpiCards'
import { StockTable } from '@/features/stocks/view/components/StockTable/StockTable'
import { useStockListViewModel } from '@/features/stocks/viewmodel/useStockListViewModel'
import { Badge, ListCard } from '@/shared/ui'
import styles from './StockListPage.module.css'

export function StockListPage() {
  const vm = useStockListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>재고 조회</h1>
          {vm.branchScopeName && <Badge tone="primary">{vm.branchScopeName}</Badge>}
        </div>
      </div>

      <StockKpiCards cards={vm.kpiCards} onToggleFilter={vm.toggleKpiFilter} />

      <StockFilterBar
        keyword={vm.keywordDraft}
        canFilterWarehouse={vm.canFilterWarehouse}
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
        <ListCard
          label="재고 목록"
          className={styles.listCard}
          isError={vm.isError}
          errorMessage={vm.errorMessage}
          onRetry={vm.retry}
          isEmpty={vm.isEmpty}
          emptyMessage="검색 결과가 없습니다"
          onReset={vm.reset}
          totalElements={vm.totalElements}
          unit="건"
          pageSize={vm.pageSize}
          onPageSizeChange={vm.changePageSize}
          page={vm.currentPage}
          totalPages={vm.totalPages}
          onPageChange={vm.goToPage}
        >
          <StockTable
            rows={vm.rows}
            sortField={vm.sortField}
            sortDirection={vm.sortDirection}
            selectedStockId={vm.selectedStockId}
            isLoading={vm.isLoading}
            onSortChange={vm.toggleSort}
            onSelect={vm.selectRow}
          />
        </ListCard>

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
