import clsx from 'clsx'
import styles from './WarehouseTypeTag.module.css'

type WarehouseTypeTagProps = {
  isHq: boolean
  label: string
}

// 창고 유형 표시. 권역은 남색 채움, 지점은 점선 테두리
export function WarehouseTypeTag({ isHq, label }: WarehouseTypeTagProps) {
  return <span className={clsx(styles.tag, isHq ? styles.hq : styles.branch)}>{label}</span>
}
