import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { PurchaseOrderFilterBar } from '@/features/purchaseOrders/view/components/PurchaseOrderFilterBar/PurchaseOrderFilterBar'
import { PurchaseOrderKpiCards } from '@/features/purchaseOrders/view/components/PurchaseOrderKpiCards/PurchaseOrderKpiCards'
import { PurchaseOrderTable } from '@/features/purchaseOrders/view/components/PurchaseOrderTable/PurchaseOrderTable'
import { usePurchaseOrderListViewModel } from '@/features/purchaseOrders/viewmodel/usePurchaseOrderListViewModel'
import { Badge, ListCard } from '@/shared/ui'
import styles from './PurchaseOrderListPage.module.css'

export function PurchaseOrderListPage() {
  const vm = usePurchaseOrderListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>구매 주문</h1>
          <Badge tone="primary">데이터 범위: 전사</Badge>
        </div>
        {vm.canCreate && (
          <Link to={vm.createHref} className={styles.createLink}>
            <Plus className={styles.createIcon} aria-hidden />
            구매 주문 등록
          </Link>
        )}
      </div>

      <PurchaseOrderKpiCards cards={vm.kpiCards} onPress={vm.pressKpi} />

      <PurchaseOrderFilterBar
        keyword={vm.keywordDraft}
        vendor={vm.vendor}
        vendorOptions={vm.vendorOptions}
        isVendorLoading={vm.isVendorLoading}
        isVendorError={vm.isVendorError}
        warehouse={vm.warehouse}
        warehouseOptions={vm.warehouseOptions}
        isWarehouseLoading={vm.isWarehouseLoading}
        isWarehouseError={vm.isWarehouseError}
        from={vm.from}
        to={vm.to}
        isRangeReversed={vm.isRangeReversed}
        rangeNotice={vm.rangeNotice}
        statusChips={vm.statusChips}
        isOverdueOnly={vm.isOverdueOnly}
        sort={vm.sortValue}
        sortOptions={vm.sortOptions}
        isSearching={vm.isSearching}
        onKeywordChange={vm.changeKeywordDraft}
        onSearch={vm.search}
        onVendorChange={vm.changeVendor}
        onWarehouseChange={vm.changeWarehouse}
        onFromChange={vm.changeFrom}
        onToChange={vm.changeTo}
        onStatusToggle={vm.toggleStatus}
        onOverdueClear={vm.clearOverdue}
        onSortChange={vm.changeSortOption}
        onReset={vm.reset}
      />

      <ListCard
        label="구매 주문 목록"
        notice={vm.isRangeReversed ? '시작일이 종료일보다 늦어 조회할 수 없습니다.' : undefined}
        isError={vm.isError}
        errorMessage={vm.errorMessage}
        onRetry={vm.retry}
        isEmpty={vm.isEmpty}
        emptyMessage="조건에 맞는 구매 주문이 없습니다"
        onReset={vm.reset}
        totalElements={vm.totalElements}
        unit="건"
        hint="PO 번호나 상세를 누르면 상세 화면으로 이동합니다"
        pageSize={vm.pageSize}
        onPageSizeChange={vm.changePageSize}
        page={vm.currentPage}
        totalPages={vm.totalPages}
        onPageChange={vm.goToPage}
      >
        <PurchaseOrderTable
          rows={vm.rows}
          sortField={vm.sortField}
          sortDirection={vm.sortDirection}
          isLoading={vm.isLoading}
          onSortChange={vm.toggleSort}
        />
      </ListCard>
    </div>
  )
}
