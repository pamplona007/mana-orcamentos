import { Outlet, NavLink, Link } from 'react-router-dom'
import { IconSun, IconMoon } from '@tabler/icons-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import styles from './styles.module.scss'
import { useTheme } from '@/hooks/useTheme'

const SAVED_BADGE_DURATION_MS = 1600

type AppShellProps = {
  initialShowSavedBadge?: boolean
}

export type AppShellCtx = { showSavedBadge: () => void }

export function AppShell({ initialShowSavedBadge = false }: AppShellProps = {}) {
  const { theme, toggle } = useTheme()
  const [savedVisible, setSavedVisible] = useState(initialShowSavedBadge)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearHideTimer = useCallback(() => {
    if (hideTimer.current !== null) {
      clearTimeout(hideTimer.current)
      hideTimer.current = null
    }
  }, [])

  const scheduleHide = useCallback(() => {
    clearHideTimer()
    hideTimer.current = setTimeout(() => {
      hideTimer.current = null
      setSavedVisible(false)
    }, SAVED_BADGE_DURATION_MS)
  }, [clearHideTimer])

  const showSavedBadge = useCallback(() => {
    // Enquanto o timer está ativo o badge já está visível: preserva o
    // comportamento original de não reiniciar a janela de 1,6 s.
    if (hideTimer.current !== null) return
    setSavedVisible(true)
    scheduleHide()
  }, [scheduleHide])

  // O badge inicial (via prop) também some sozinho; a limpeza do timer evita
  // setState após o unmount. Nenhum setState é feito de forma síncrona no efeito.
  useEffect(() => {
    if (initialShowSavedBadge) scheduleHide()
    return clearHideTimer
  }, [initialShowSavedBadge, scheduleHide, clearHideTimer])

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
