import clsx from 'clsx'
import { Link, NavLink } from 'react-router'
import type { MenuItem } from './menuConfig'
import styles from './AppSidebar.module.css'

type AppSidebarProps = {
  menus: readonly MenuItem[]
}

export function AppSidebar({ menus }: AppSidebarProps) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <Link to="/" className={styles.logo} aria-label="홈으로 이동">
          <img
            src={`${import.meta.env.BASE_URL}hyundai_partsever_logo.svg`}
            alt="HYUNDAI PartsEver"
          />
        </Link>
      </div>
      <nav aria-label="주 메뉴">
        <ul className={styles.menuList}>
          {menus.map((menu) => (
            <li key={menu.path}>
              <NavLink
                to={menu.path}
                end={menu.isExact}
                className={({ isActive }) => clsx(styles.menuLink, isActive && styles.active)}
              >
                <menu.icon className={styles.menuIcon} aria-hidden />
                <span>{menu.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
