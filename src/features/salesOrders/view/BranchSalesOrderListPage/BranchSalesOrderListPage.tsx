import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { BranchSalesOrderFilterBar } from '@/features/salesOrders/view/components/BranchSalesOrderFilterBar/BranchSalesOrderFilterBar'
import { BranchSalesOrderKpiCards } from '@/features/salesOrders/view/components/BranchSalesOrderKpiCards/BranchSalesOrderKpiCards'
import { BranchSalesOrderTable } from '@/features/salesOrders/view/components/BranchSalesOrderTable/BranchSalesOrderTable'
import { useBranchSalesOrderListViewModel } from '@/features/salesOrders/viewmodel/useBranchSalesOrderListViewModel'
import { Badge, ListCard } from '@/shared/ui'
import styles from './BranchSalesOrderListPage.module.css'

export function BranchSalesOrderListPage() {
  const vm = useBranchSalesOrderListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>내 지점 발주 요청</h1>
          <Badge tone="primary">데이터 범위: {vm.branchName}</Badge>
        </div>
        {vm.canCreate && (
          <Link to={vm.createHref} className={styles.createLink}>
            <Plus className={styles.createIcon} aria-hidden />
            발주 요청 등록
          </Link>
        )}
      </div>

      <BranchSalesOrderKpiCards cards={vm.kpiCards} onPress={vm.pressKpi} />

      <BranchSalesOrderFilterBar
        keyword={vm.keywordDraft}
        from={vm.from}
        to={vm.to}
        rangeError={vm.rangeError}
        statusChips={vm.statusChips}
        activeCountText={vm.activeCountText}
        receivedCountText={vm.receivedCountText}
        closedCountText={vm.closedCountText}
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
        emptyMessage="조건에 맞는 발주 요청이 없습니다"
        onReset={vm.reset}
        totalElements={vm.totalElements}
        unit="건"
        hint="요청번호나 상세를 누르면 상세 화면으로 이동합니다"
        pageSize={vm.pageSize}
        onPageSizeChange={vm.changePageSize}
        page={vm.currentPage}
        totalPages={vm.totalPages}
        onPageChange={vm.goToPage}
      >
        <BranchSalesOrderTable rows={vm.rows} isLoading={vm.isLoading} />
      </ListCard>
    </div>
  )
}
