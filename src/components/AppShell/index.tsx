import { Outlet, NavLink, Link } from 'react-router-dom'
import { IconSun, IconMoon } from '@tabler/icons-react'
import { useCallback, useEffect, useState } from 'react'
import styles from './styles.module.scss'
import { useTheme } from '@/hooks/useTheme'

type AppShellProps = {
  showSavedBadge?: boolean
}

export type AppShellCtx = { showSavedBadge: () => void }

export function AppShell({ showSavedBadge: initialShowSavedBadge = false }: AppShellProps = {}) {
  const { theme, toggle } = useTheme()
  const [savedVisible, setSavedVisible] = useState(false)

  const showSavedBadge = useCallback(() => {
    setSavedVisible(true)
  }, [])

  useEffect(() => {
    if (savedVisible || initialShowSavedBadge) {
      setSavedVisible(true)
    }
  }, [savedVisible, initialShowSavedBadge])

  useEffect(() => {
    if (!savedVisible) return
    const t = setTimeout(() => setSavedVisible(false), 1600)
    return () => clearTimeout(t)
  }, [savedVisible])

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link to="/" className={styles.brand} aria-label="Maná Pizzas & Eventos, início">
          <img src="/logo-mana.png" alt="" width={66} height={44} />
          <div>
            <div className={styles.brandName}>Maná Pizzas</div>
            <div className={styles.brandTagline}>Rodízio em casa</div>
          </div>
        </Link>

        <div className={styles.center} aria-live="polite">
          <span
            data-testid="saved-badge"
            data-saved-visible={String(savedVisible)}
            className={`${styles.savedBadge} ${savedVisible ? styles.savedBadgeVisible : ''}`}
          >
            <span className={styles.savedDot} aria-hidden="true" />
            Salvo
          </span>
        </div>

        <div className={styles.actions}>
          <nav className={styles.nav} aria-label="Navegação principal">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
              }
            >
              Editor
            </NavLink>
            <NavLink
              to="/preview"
              className={({ isActive }) =>
                isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
              }
            >
              Preview
            </NavLink>
            <NavLink
              to="/history"
              className={({ isActive }) =>
                isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
              }
            >
              Histórico
            </NavLink>
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
              }
            >
              Configurações
            </NavLink>
          </nav>
          <button
            type="button"
            onClick={toggle}
            className={`${styles.navLink} ${styles.themeToggle}`}
            aria-label={`Trocar para tema ${theme === 'dark' ? 'claro' : 'escuro'}`}
          >
            {theme === 'dark' ? (
              <IconSun size={16} aria-hidden="true" />
            ) : (
              <IconMoon size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet context={{ showSavedBadge }} />
      </main>
    </div>
  )
}
