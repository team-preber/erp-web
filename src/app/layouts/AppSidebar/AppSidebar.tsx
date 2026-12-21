import clsx from 'clsx'
import { Link, NavLink } from 'react-router'
import type { MenuGroup } from './menuConfig'
import styles from './AppSidebar.module.css'

type AppSidebarProps = {
  groups: readonly MenuGroup[]
}

export function AppSidebar({ groups }: AppSidebarProps) {
  return (
    <aside className={styles.sidebar}>
      <Link to="/" className={styles.logo} aria-label="홈으로 이동">
        <img
          src={`${import.meta.env.BASE_URL}hyundai_partsever_logo.svg`}
          alt="HYUNDAI PartsEver"
        />
      </Link>
      <nav aria-label="주 메뉴" className={styles.nav}>
        {groups.map((group, index) => (
          <section key={group.title} aria-labelledby={`menu-group-${index}`}>
            <h2 id={`menu-group-${index}`} className={styles.groupTitle}>
              {group.title}
            </h2>
            <ul className={styles.menuList}>
              {group.items.map((menu) => (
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
          </section>
        ))}
      </nav>
    </aside>
  )
}
