import { StockMovementDetailModal } from '@/features/stocks/view/components/StockMovementDetailModal/StockMovementDetailModal'
import { StockMovementFilterBar } from '@/features/stocks/view/components/StockMovementFilterBar/StockMovementFilterBar'
import { StockMovementTable } from '@/features/stocks/view/components/StockMovementTable/StockMovementTable'
import { useStockMovementListViewModel } from '@/features/stocks/viewmodel/useStockMovementListViewModel'
import { Badge, ListCard } from '@/shared/ui'
import styles from './StockMovementListPage.module.css'

export function StockMovementListPage() {
  const vm = useStockMovementListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>재고 이력</h1>
        {vm.branchScopeName && <Badge tone="primary">{vm.branchScopeName}</Badge>}
      </div>

      <StockMovementFilterBar
        keyword={vm.keywordDraft}
        itemSku={vm.itemSku}
        canFilterWarehouse={vm.canFilterWarehouse}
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

      <ListCard
        label="이력 목록"
        notice={vm.isRangeReversed ? '시작일이 종료일보다 늦어 조회할 수 없습니다.' : undefined}
        isError={vm.isError}
        errorMessage={vm.errorMessage}
        onRetry={vm.retry}
        isEmpty={vm.isEmpty}
        emptyMessage="조건에 맞는 이력이 없습니다"
        onReset={vm.reset}
        totalElements={vm.totalElements}
        unit="건"
        pageSize={vm.pageSize}
        onPageSizeChange={vm.changePageSize}
        page={vm.currentPage}
        totalPages={vm.totalPages}
        onPageChange={vm.goToPage}
      >
        <StockMovementTable
          items={vm.items}
          sortField={vm.sortField}
          sortDirection={vm.sortDirection}
          isLoading={vm.isLoading}
          onSortChange={vm.toggleSort}
          onOpenDetail={vm.openDetail}
        />
      </ListCard>

      {vm.detailId !== null && (
        <StockMovementDetailModal movementId={vm.detailId} onClose={vm.closeDetail} />
      )}
    </div>
  )
}
