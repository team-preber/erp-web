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
