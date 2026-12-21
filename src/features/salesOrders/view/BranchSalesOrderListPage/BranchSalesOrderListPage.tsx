import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { SalesOrderFilterBar } from '@/features/salesOrders/view/components/SalesOrderFilterBar/SalesOrderFilterBar'
import { SalesOrderKpiCards } from '@/features/salesOrders/view/components/SalesOrderKpiCards/SalesOrderKpiCards'
import { SalesOrderTable } from '@/features/salesOrders/view/components/SalesOrderTable/SalesOrderTable'
import { useBranchSalesOrderListViewModel } from '@/features/salesOrders/viewmodel/useBranchSalesOrderListViewModel'
import { ListCard } from '@/shared/ui'
import styles from './BranchSalesOrderListPage.module.css'

export function BranchSalesOrderListPage() {
  const vm = useBranchSalesOrderListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>내 지점 발주 요청</h1>
        </div>
        {vm.canCreate && (
          <Link to={vm.createHref} className={styles.createLink}>
            <Plus className={styles.createIcon} aria-hidden />
            발주 요청 등록
          </Link>
        )}
      </div>

      <SalesOrderKpiCards cards={vm.kpiCards} onPress={vm.pressKpi} />

      <SalesOrderFilterBar
        keyword={vm.keywordDraft}
        from={vm.from}
        to={vm.to}
        rangeError={vm.rangeError}
        statusChips={vm.statusChips}
        isOverdueOnly={vm.isOverdueOnly}
        sort={vm.sort}
        sortOptions={vm.sortOptions}
        isSearching={vm.isSearching}
        onKeywordChange={vm.changeKeywordDraft}
        onSearch={vm.search}
        onFromChange={vm.changeFrom}
        onToChange={vm.changeTo}
        onStatusToggle={vm.toggleStatus}
        onOverdueClear={vm.clearOverdue}
        onSortChange={vm.changeSort}
        onReset={vm.reset}
      />

      <ListCard
        label="발주 요청 목록"
        isError={vm.isError}
        errorMessage={vm.errorMessage}
        onRetry={vm.retry}
        isEmpty={vm.isEmpty}
        emptyMessage="지정하신 기간 내 항목이 없습니다"
        onReset={vm.reset}
        totalElements={vm.totalElements}
        unit="건"
        pageSize={vm.pageSize}
        onPageSizeChange={vm.changePageSize}
        page={vm.currentPage}
        totalPages={vm.totalPages}
        onPageChange={vm.goToPage}
      >
        <SalesOrderTable rows={vm.rows} isLoading={vm.isLoading} />
      </ListCard>
    </div>
  )
}
