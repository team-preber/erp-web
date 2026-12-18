import { SalesOrderFilterBar } from '@/features/salesOrders/view/components/SalesOrderFilterBar/SalesOrderFilterBar'
import { SalesOrderKpiCards } from '@/features/salesOrders/view/components/SalesOrderKpiCards/SalesOrderKpiCards'
import { SalesOrderTable } from '@/features/salesOrders/view/components/SalesOrderTable/SalesOrderTable'
import { useSalesOrderListViewModel } from '@/features/salesOrders/viewmodel/useSalesOrderListViewModel'
import { Badge, ListCard } from '@/shared/ui'
import styles from './SalesOrderListPage.module.css'

// SO-01 본사 발주 요청 목록 (전 지점). 지점 발주는 지점 화면에서 작성
export function SalesOrderListPage() {
  const vm = useSalesOrderListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>발주 요청</h1>
          <Badge tone="primary">데이터 범위: 전 지점</Badge>
        </div>
      </div>

      <SalesOrderKpiCards cards={vm.kpiCards} onPress={vm.pressKpi} />

      <SalesOrderFilterBar
        keyword={vm.keywordDraft}
        branchFilter={vm.branchFilter}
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
        hint="요청번호나 검토를 누르면 상세 화면에서 승인, 거절할 수 있습니다"
        pageSize={vm.pageSize}
        onPageSizeChange={vm.changePageSize}
        page={vm.currentPage}
        totalPages={vm.totalPages}
        onPageChange={vm.goToPage}
      >
        <SalesOrderTable rows={vm.rows} isLoading={vm.isLoading} showBranch actionLabel="검토" />
      </ListCard>
    </div>
  )
}
