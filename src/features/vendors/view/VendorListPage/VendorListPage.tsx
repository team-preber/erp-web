import { Plus } from 'lucide-react'
import { VendorFilterBar } from '@/features/vendors/view/components/VendorFilterBar/VendorFilterBar'
import { VendorFormModal } from '@/features/vendors/view/components/VendorFormModal/VendorFormModal'
import { VendorStatusDialog } from '@/features/vendors/view/components/VendorStatusDialog/VendorStatusDialog'
import { VendorTable } from '@/features/vendors/view/components/VendorTable/VendorTable'
import { useVendorListViewModel } from '@/features/vendors/viewmodel/useVendorListViewModel'
import { Button, ErrorState, Pagination, Select } from '@/shared/ui'
import styles from './VendorListPage.module.css'

export function VendorListPage() {
  const vm = useVendorListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>공급사 관리</h1>
        <Button type="button" onClick={vm.openCreate}>
          <Plus className={styles.buttonIcon} aria-hidden />
          공급사 추가
        </Button>
      </div>

      <VendorFilterBar
        keyword={vm.keywordDraft}
        category={vm.category}
        categoryOptions={vm.categoryOptions}
        status={vm.status}
        statusOptions={vm.statusOptions}
        isSearching={vm.isSearching}
        onKeywordChange={vm.changeKeywordDraft}
        onSearch={vm.search}
        onCategoryChange={vm.changeCategory}
        onStatusChange={vm.changeStatus}
        onReset={vm.reset}
      />

      <section className={styles.listCard} aria-label="공급사 목록">
        {vm.isError && <ErrorState message={vm.errorMessage} onRetry={vm.retry} />}
        {vm.isEmpty && (
          <div className={styles.empty}>
            <p>검색 조건에 맞는 공급사가 없습니다.</p>
            <Button type="button" variant="secondary" onClick={vm.reset}>
              필터 초기화
            </Button>
          </div>
        )}
        {!vm.isError && !vm.isEmpty && (
          <VendorTable
            rows={vm.rows}
            sortField={vm.sortField}
            sortDirection={vm.sortDirection}
            isLoading={vm.isLoading}
            onSortChange={vm.toggleSort}
            onOpenDetail={vm.openDetail}
            onRequestStatusChange={vm.openStatusChange}
          />
        )}

        <div className={styles.listFooter}>
          <span>
            총 <strong className={styles.count}>{vm.totalElements}</strong>곳
          </span>
          <span className={styles.hint}>
            공급사명을 누르면 상세로 이동합니다. 비활성 공급사는 구매 주문 등록에서 선택할 수
            없습니다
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

      {vm.formTarget && <VendorFormModal target={vm.formTarget} onClose={vm.closeForm} />}

      <VendorStatusDialog
        isOpen={vm.statusTarget !== null}
        code={vm.statusTarget?.code ?? ''}
        name={vm.statusTarget?.name ?? ''}
        isActive={vm.statusTarget?.isActive ?? true}
        isPending={vm.isChangingStatus}
        onConfirm={vm.confirmStatusChange}
        onClose={vm.closeStatusChange}
      />
    </div>
  )
}
