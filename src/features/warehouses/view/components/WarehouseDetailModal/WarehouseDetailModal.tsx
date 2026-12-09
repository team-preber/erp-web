import clsx from 'clsx'
import { WarehouseTypeTag } from '@/features/warehouses/view/components/WarehouseTypeTag/WarehouseTypeTag'
import { useWarehouseDetailViewModel } from '@/features/warehouses/viewmodel/useWarehouseDetailViewModel'
import { Badge, Button, ErrorState, Modal, Pagination, Select } from '@/shared/ui'
import styles from './WarehouseDetailModal.module.css'

type WarehouseDetailModalProps = {
  warehouseId: number
  onClose: () => void
  onEdit: (warehouseId: number) => void
}

const SKELETON_ROW_COUNT = 4

// 창고 상세 (권역: 담당 지점 목록 / 지점: 소속 권역 창고)
export function WarehouseDetailModal({ warehouseId, onClose, onEdit }: WarehouseDetailModalProps) {
  const vm = useWarehouseDetailViewModel(warehouseId, onClose)

  return (
    <Modal
      isOpen
      title={vm.title}
      titleAside={
        vm.isLoaded && (
          <>
            <WarehouseTypeTag isHq={vm.isHq} label={vm.typeLabel} />
            <Badge tone={vm.isActive ? 'success' : 'neutral'}>{vm.statusLabel}</Badge>
          </>
        )
      }
      onRequestClose={vm.close}
      footer={
        <div className={styles.footerActions}>
          <Button type="button" variant="secondary" onClick={vm.close}>
            닫기
          </Button>
          {vm.canEdit && (
            <Button type="button" onClick={() => onEdit(warehouseId)}>
              수정
            </Button>
          )}
        </div>
      }
    >
      {vm.isError && <ErrorState message={vm.errorMessage} onRetry={vm.retry} />}
      {vm.isLoading && <p className={styles.loading}>창고 정보를 불러오는 중…</p>}

      {vm.isLoaded && (
        <dl className={styles.info}>
          {vm.infoFields.map((field) => (
            <div key={field.label} className={clsx(styles.field, field.isWide && styles.wide)}>
              <dt className={styles.label}>{field.label}</dt>
              <dd className={styles.value}>{field.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {vm.isLoaded && vm.isHq && (
        <section className={styles.branches} aria-label="담당 지점">
          <h3 className={styles.branchTitle}>
            담당 지점 <strong className={styles.count}>{vm.branchCount}</strong>곳
          </h3>

          {vm.isBranchError ? (
            <ErrorState message="담당 지점을 불러오지 못했습니다." onRetry={vm.retryBranches} />
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col" className={clsx(styles.th, styles.colCode)}>
                    창고코드
                  </th>
                  <th scope="col" className={clsx(styles.th, styles.colName)}>
                    지점명
                  </th>
                  <th scope="col" className={styles.th}>
                    주소
                  </th>
                  <th scope="col" className={clsx(styles.th, styles.colStatus)}>
                    상태
                  </th>
                </tr>
              </thead>
              <tbody>
                {vm.isBranchLoading &&
                  Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
                    <tr key={`skeleton-${index}`} className={styles.row} aria-hidden>
                      <td colSpan={4} className={styles.td}>
                        <span className={styles.skeleton} />
                      </td>
                    </tr>
                  ))}
                {!vm.isBranchLoading && vm.branchRows.length === 0 && (
                  <tr className={styles.row}>
                    <td colSpan={4} className={clsx(styles.td, styles.emptyCell)}>
                      담당 지점이 없습니다.
                    </td>
                  </tr>
                )}
                {vm.branchRows.map((branch) => (
                  <tr
                    key={branch.id}
                    className={clsx(styles.row, !branch.isActive && styles.inactive)}
                  >
                    <td className={clsx(styles.td, styles.code)}>{branch.code}</td>
                    <td className={clsx(styles.td, styles.name)}>{branch.name}</td>
                    <td className={clsx(styles.td, styles.address)} title={branch.addressText}>
                      {branch.addressText}
                    </td>
                    <td className={styles.td}>
                      <Badge tone={branch.isActive ? 'success' : 'neutral'}>
                        {branch.statusLabel}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {vm.branchCount > 0 && (
            <div className={styles.branchFooter}>
              <span>
                총 <strong className={styles.count}>{vm.branchCount}</strong>곳
              </span>
              <span className={styles.pageSizeLabel}>페이지당</span>
              <Select
                aria-label="담당 지점 페이지당 개수"
                className={styles.pageSize}
                options={vm.branchPageSizeOptions}
                value={vm.branchPageSize}
                onValueChange={vm.changeBranchPageSize}
              />
              <Pagination
                page={vm.branchPage}
                totalPages={vm.branchTotalPages}
                onPageChange={vm.goToBranchPage}
              />
            </div>
          )}
        </section>
      )}
    </Modal>
  )
}
