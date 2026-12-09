import { Plus } from 'lucide-react'
import { ItemFormModal } from '@/features/items/view/components/ItemFormModal/ItemFormModal'
import { ItemFilterBar } from '@/features/items/view/components/ItemFilterBar/ItemFilterBar'
import { ItemTable } from '@/features/items/view/components/ItemTable/ItemTable'
import { useItemListViewModel } from '@/features/items/viewmodel/useItemListViewModel'
import { Badge, Button, ConfirmDialog, ErrorState, Pagination } from '@/shared/ui'
import styles from './ItemListPage.module.css'

export function ItemListPage() {
  const vm = useItemListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>부품 마스터</h1>
          <Badge tone="primary">전사 공통</Badge>
          {vm.isReadOnly && <Badge tone="outline">조회 전용</Badge>}
        </div>
        {vm.canWrite && (
          <Button type="button" onClick={vm.openCreate}>
            <Plus className={styles.buttonIcon} aria-hidden />
            부품 추가
          </Button>
        )}
      </div>

      <ItemFilterBar
        draft={vm.draft}
        categoryOptions={vm.categoryOptions}
        subCategoryOptions={vm.subCategoryOptions}
        statusOptions={vm.statusOptions}
        isCategoryDisabled={vm.isCategoryDisabled}
        isSubCategoryDisabled={vm.isSubCategoryDisabled}
        subCategoryHint={vm.subCategoryHint}
        sortValue={vm.sortValue}
        sortOptions={vm.sortOptions}
        isSearching={vm.isSearching}
        onKeywordChange={vm.changeDraftKeyword}
        onCategoryChange={vm.changeDraftCategory}
        onSubCategoryChange={vm.changeDraftSubCategory}
        onStatusChange={vm.changeDraftStatus}
        onSearch={vm.search}
        onSortChange={vm.selectSort}
        onReset={vm.reset}
      />

      <section className={styles.listCard} aria-label="부품 목록">
        <div className={styles.listHeader}>
          <span>
            검색 결과 <strong className={styles.count}>{vm.totalElements}</strong>건
          </span>
          <span className={styles.listHint}>
            부품코드를 누르면 상세가 열립니다 · 아래로 스크롤하면 다음 10건을 이어 불러옵니다
          </span>
        </div>

        {vm.isError && <ErrorState message={vm.errorMessage} onRetry={vm.retry} />}
        {vm.isEmpty && (
          <div className={styles.empty}>
            <p>조회된 부품이 없습니다.</p>
            <Button type="button" variant="secondary" onClick={vm.reset}>
              필터 초기화
            </Button>
          </div>
        )}
        {!vm.isError && !vm.isEmpty && (
          // 조회 조건이 바뀌면 새로 그려서 스크롤을 맨 위로 되돌린다
          <ItemTable
            key={vm.listKey}
            rows={vm.rows}
            sortField={vm.sortField}
            sortDirection={vm.sortDirection}
            canWrite={vm.canWrite}
            isLoading={vm.isLoading}
            hasNextPage={vm.hasNextPage}
            isFetchingNextPage={vm.isFetchingNextPage}
            isNextPageError={vm.isNextPageError}
            onSortChange={vm.toggleSort}
            onOpenDetail={vm.openDetail}
            onRequestStatusChange={vm.openStatusChange}
            onLoadMore={vm.loadNextPage}
            onVisiblePageChange={vm.changeVisiblePage}
          />
        )}

        <div className={styles.listFooter}>
          <span className={styles.footerText}>총 {vm.totalElements}건 · 한 페이지 10건</span>
          {vm.totalElements > 0 && (
            <Pagination
              page={vm.currentPage}
              totalPages={vm.totalPages}
              onPageChange={vm.goToPage}
            />
          )}
        </div>
      </section>

      {vm.formTarget && (
        <ItemFormModal target={vm.formTarget} onClose={vm.closeForm} onCreated={vm.showFirstPage} />
      )}

      <ConfirmDialog
        isOpen={vm.statusTarget !== null}
        title={vm.statusTarget?.isActive ? '부품을 비활성화할까요?' : '부품을 다시 활성화할까요?'}
        description={
          <>
            <p className={styles.dialogItem}>
              <span className={styles.dialogSku}>{vm.statusTarget?.sku}</span> ·{' '}
              {vm.statusTarget?.name}
            </p>
            {vm.statusTarget?.isActive && (
              <p>비활성 부품은 새 구매 주문·발주 요청에서 선택할 수 없습니다.</p>
            )}
          </>
        }
        confirmLabel={vm.statusTarget?.isActive ? '비활성화' : '활성화'}
        tone={vm.statusTarget?.isActive ? 'danger' : 'primary'}
        isPending={vm.isChangingStatus}
        onConfirm={vm.confirmStatusChange}
        onClose={vm.closeStatusChange}
      />
    </div>
  )
}
