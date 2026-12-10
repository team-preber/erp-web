import { Menu } from '@base-ui/react/menu'
import clsx from 'clsx'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import styles from './DropdownMenu.module.css'

export type DropdownMenuItem = {
  key: string
  label: string
  icon?: LucideIcon
  tone?: 'default' | 'danger' | 'success'
  onSelect: () => void
  // 앞 항목과 구분선으로 나눈다
  hasDivider?: boolean
  // 고를 수 없는 항목 (예: 본인 계정 비활성화)
  disabled?: boolean
  // 마우스를 올리면 보이는 안내 (막힌 이유 등)
  title?: string
}

type DropdownMenuProps = {
  triggerLabel: string
  triggerIcon: ReactNode
  items: readonly DropdownMenuItem[]
}

// 행액션 ⋮
export function DropdownMenu({ triggerLabel, triggerIcon, items }: DropdownMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger className={styles.trigger} aria-label={triggerLabel}>
        {triggerIcon}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className={styles.positioner} sideOffset={4} align="end">
          <Menu.Popup className={styles.popup}>
            {items.map((item) => (
              <div key={item.key}>
                {item.hasDivider ? <Menu.Separator className={styles.divider} /> : null}
                <Menu.Item
                  className={clsx(styles.item, item.tone && styles[item.tone])}
                  disabled={item.disabled}
                  title={item.title}
                  onClick={item.onSelect}
                >
                  {item.icon ? <item.icon className={styles.icon} aria-hidden /> : null}
                  {item.label}
                </Menu.Item>
              </div>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
