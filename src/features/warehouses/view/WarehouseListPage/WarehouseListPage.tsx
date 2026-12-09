import { WarehouseFilterBar } from '@/features/warehouses/view/components/WarehouseFilterBar/WarehouseFilterBar'
import { WarehouseTable } from '@/features/warehouses/view/components/WarehouseTable/WarehouseTable'
import { useWarehouseListViewModel } from '@/features/warehouses/viewmodel/useWarehouseListViewModel'
import { Badge, Button, ErrorState, Pagination, Select } from '@/shared/ui'
import styles from './WarehouseListPage.module.css'

export function WarehouseListPage() {
  const vm = useWarehouseListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>창고 관리</h1>
          <Badge tone="primary">전사 마스터</Badge>
        </div>
      </div>

      <WarehouseFilterBar
        keyword={vm.keywordDraft}
        type={vm.type}
        typeOptions={vm.typeOptions}
        status={vm.status}
        statusOptions={vm.statusOptions}
        isSearching={vm.isSearching}
        onKeywordChange={vm.changeKeywordDraft}
        onSearch={vm.search}
        onTypeChange={vm.changeType}
        onStatusChange={vm.changeStatus}
        onReset={vm.reset}
      />

      <section className={styles.listCard} aria-label="창고 목록">
        {vm.isError && <ErrorState message={vm.errorMessage} onRetry={vm.retry} />}
        {vm.isEmpty && (
          <div className={styles.empty}>
            <p>검색 조건에 맞는 창고가 없습니다.</p>
            <Button type="button" variant="secondary" onClick={vm.reset}>
              필터 초기화
            </Button>
          </div>
        )}
        {!vm.isError && !vm.isEmpty && (
          <WarehouseTable
            rows={vm.rows}
            sortField={vm.sortField}
            sortDirection={vm.sortDirection}
            isLoading={vm.isLoading}
            onSortChange={vm.toggleSort}
          />
        )}

        <div className={styles.listFooter}>
          <span>
            총 <strong className={styles.count}>{vm.totalElements}</strong>개
          </span>
          <span className={styles.pageSizeLabel}>페이지당</span>
          <Select
            aria-label="페이지당 개수"
            className={styles.pageSize}
            options={vm.pageSizeOptions}
            value={vm.pageSize}
            onValueChange={vm.changePageSize}
          />
          {vm.totalElements > 0 && (
            <Pagination
              page={vm.currentPage}
              totalPages={vm.totalPages}
              onPageChange={vm.goToPage}
            />
          )}
        </div>
      </section>
    </div>
  )
}
