import { Plus } from 'lucide-react'
import { WarehouseDetailModal } from '@/features/warehouses/view/components/WarehouseDetailModal/WarehouseDetailModal'
import { WarehouseFormModal } from '@/features/warehouses/view/components/WarehouseFormModal/WarehouseFormModal'
import { WarehouseFilterBar } from '@/features/warehouses/view/components/WarehouseFilterBar/WarehouseFilterBar'
import { WarehouseTable } from '@/features/warehouses/view/components/WarehouseTable/WarehouseTable'
import { useWarehouseListViewModel } from '@/features/warehouses/viewmodel/useWarehouseListViewModel'
import { Badge, Button, ConfirmDialog, ListCard } from '@/shared/ui'
import styles from './WarehouseListPage.module.css'

export function WarehouseListPage() {
  const vm = useWarehouseListViewModel()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>창고 관리</h1>
          <Badge tone="primary">전사 마스터</Badge>
          {vm.isReadOnly && <Badge tone="outline">조회 전용</Badge>}
        </div>
        {vm.canWrite && (
          <Button type="button" onClick={vm.openCreate}>
            <Plus className={styles.buttonIcon} aria-hidden />
            창고 추가
          </Button>
        )}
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

      <ListCard
        label="창고 목록"
        isError={vm.isError}
        errorMessage={vm.errorMessage}
        onRetry={vm.retry}
        isEmpty={vm.isEmpty}
        emptyMessage="검색 조건에 맞는 창고가 없습니다."
        onReset={vm.reset}
        totalElements={vm.totalElements}
        unit="개"
        hint="행을 누르면 창고 상세가 열립니다"
        pageSize={vm.pageSize}
        onPageSizeChange={vm.changePageSize}
        page={vm.currentPage}
        totalPages={vm.totalPages}
        onPageChange={vm.goToPage}
      >
        <WarehouseTable
          rows={vm.rows}
          sortField={vm.sortField}
          sortDirection={vm.sortDirection}
          isLoading={vm.isLoading}
          canWrite={vm.canWrite}
          onSortChange={vm.toggleSort}
          onOpenDetail={vm.openDetail}
          onEdit={vm.openEdit}
          onRequestStatusChange={vm.openStatusChange}
        />
      </ListCard>

      {vm.detailId !== null && (
        // 창고마다 새로 그려서 담당 지점 표가 1페이지부터 시작하게 한다
        <WarehouseDetailModal
          key={vm.detailId}
          warehouseId={vm.detailId}
          onClose={vm.closeDetail}
          onEdit={vm.openEdit}
        />
      )}

      {vm.formTarget && <WarehouseFormModal target={vm.formTarget} onClose={vm.closeForm} />}

      <ConfirmDialog
        isOpen={vm.statusTarget !== null}
        title={vm.statusTarget?.isActive ? '창고를 비활성화할까요?' : '창고를 다시 활성화할까요?'}
        description={
          <>
            <p className={styles.dialogTarget}>
              <span className={styles.dialogCode}>{vm.statusTarget?.code}</span> ·{' '}
              {vm.statusTarget?.name}
            </p>
            {vm.statusTarget?.isActive ? (
              <ul className={styles.dialogNotes}>
                <li>진행 중인 주문이 남아 있으면 비활성화할 수 없습니다</li>
                <li>재고가 남아 있어도 비활성화할 수 있으며, 남은 재고는 재고 조회에서 빠집니다</li>
                {vm.isStatusTargetHq && (
                  <li>활성 지점이 소속된 권역 창고는 비활성화할 수 없습니다</li>
                )}
                <li>비활성 창고는 입출고 대상과 창고 선택 목록에서 빠집니다</li>
                <li>지난 재고 · 거래 이력은 그대로 조회할 수 있습니다</li>
              </ul>
            ) : (
              !vm.isStatusTargetHq && (
                <p className={styles.dialogHint}>
                  소속 권역 창고가 비활성이면 다시 활성화할 수 없습니다
                </p>
              )
            )}
            {vm.statusError && (
              <p className={styles.dialogError} role="alert">
                {vm.statusError}
              </p>
            )}
          </>
        }
        confirmLabel={vm.statusTarget?.isActive ? '비활성' : '비활성 해제'}
        tone={vm.statusTarget?.isActive ? 'danger' : 'primary'}
        isPending={vm.isChangingStatus}
        onConfirm={vm.confirmStatusChange}
        onClose={vm.closeStatusChange}
      />
    </div>
  )
}
