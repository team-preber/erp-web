import { Plus } from 'lucide-react'
import { VendorFilterBar } from '@/features/vendors/view/components/VendorFilterBar/VendorFilterBar'
import { VendorFormModal } from '@/features/vendors/view/components/VendorFormModal/VendorFormModal'
import { VendorStatusDialog } from '@/features/vendors/view/components/VendorStatusDialog/VendorStatusDialog'
import { VendorTable } from '@/features/vendors/view/components/VendorTable/VendorTable'
import { useVendorListViewModel } from '@/features/vendors/viewmodel/useVendorListViewModel'
import { Button, ListCard } from '@/shared/ui'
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

      <ListCard
        label="공급사 목록"
        isError={vm.isError}
        errorMessage={vm.errorMessage}
        onRetry={vm.retry}
        isEmpty={vm.isEmpty}
        emptyMessage="검색 조건에 맞는 공급사가 없습니다."
        onReset={vm.reset}
        totalElements={vm.totalElements}
        unit="곳"
        pageSize={vm.pageSize}
        onPageSizeChange={vm.changePageSize}
        page={vm.currentPage}
        totalPages={vm.totalPages}
        onPageChange={vm.goToPage}
      >
        <VendorTable
          rows={vm.rows}
          sortField={vm.sortField}
          sortDirection={vm.sortDirection}
          isLoading={vm.isLoading}
          onSortChange={vm.toggleSort}
          onOpenDetail={vm.openDetail}
          onRequestStatusChange={vm.openStatusChange}
        />
      </ListCard>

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
