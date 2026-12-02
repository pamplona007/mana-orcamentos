import { Outlet, NavLink, Link, useLocation } from 'react-router-dom'
import { IconSun, IconMoon, IconMenu2, IconX } from '@tabler/icons-react'
import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import styles from './styles.module.scss'
import nav from './nav.module.scss'
import { useTheme } from '@/hooks/useTheme'
import { AuthContext } from '@/contexts/authContext'
import { AuthActions } from './AuthActions'
import { encontrarItemAtivo, itensOrdenados, sectionsOrdenadas } from '@/config/navigation'

const SAVED_BADGE_DURATION_MS = 1600

type AppShellProps = {
  initialShowSavedBadge?: boolean
}

export type AppShellCtx = { showSavedBadge: () => void }

export function AppShell({ initialShowSavedBadge = false }: AppShellProps = {}) {
  const { theme, toggle } = useTheme()
  const auth = useContext(AuthContext)
  const { pathname } = useLocation()
  const [savedVisible, setSavedVisible] = useState(initialShowSavedBadge)
  const [menuAberto, setMenuAberto] = useState(false)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sidebarRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  // Sem provider (render isolado em testes/showcase) a navegação é exibida
  // inteira; com provider, itens que exigem autenticação só aparecem logado.
  const autenticado = auth === null ? true : Boolean(auth.user)
  const secoes = sectionsOrdenadas()
    .map((section) => ({
      ...section,
      itens: itensOrdenados(section).filter(
        (item) => !item.requiresAuth || autenticado,
      ),
    }))
    .filter((section) => section.itens.length > 0)
  const ativo = encontrarItemAtivo(pathname)

  const fecharMenu = useCallback(() => setMenuAberto(false), [])
  const fecharDrawer = useCallback(() => {
    setMenuAberto(false)
    toggleRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!menuAberto) return
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    sidebarRef.current?.querySelector<HTMLElement>('a, button')?.focus()

    return () => {
      document.body.style.overflow = overflowAnterior
    }
  }, [menuAberto])

  useEffect(() => {
    if (!menuAberto) return
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        setMenuAberto(false)
        toggleRef.current?.focus()
      }
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [menuAberto])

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
      <a className={styles.skipLink} href="#conteudo">
        Pular para o conteúdo
      </a>

      <aside
        id="primary-navigation"
        ref={sidebarRef}
        className={`${nav.sidebar} ${menuAberto ? nav.sidebarOpen : ''}`}
        aria-label="Barra lateral de navegação"
      >
        <div className={nav.sidebarHeader}>
          <Link to="/" className={styles.brand} aria-label="Maná Pizzas & Eventos, início">
            <img
              src="/logo-mana.png"
              alt=""
              width={66}
              height={44}
              className={styles.brandImage}
            />
            <div>
              <div className={styles.brandName}>Maná Pizzas</div>
              <div className={styles.brandTagline}>Pizzas & Eventos</div>
            </div>
          </Link>
          {menuAberto ? (
            <button
              type="button"
              onClick={fecharDrawer}
              className={nav.drawerClose}
              aria-label="Fechar menu de navegação"
            >
              <IconX size={20} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <nav className={nav.nav} aria-label="Navegação principal">
          {secoes.map((section) => (
            <div
              key={section.id}
              className={nav.navGroup}
              role="group"
              aria-label={section.label}
            >
              {section.eyebrow ? (
                <span className={nav.groupEyebrow}>{section.eyebrow}</span>
              ) : null}
              <span className={nav.groupLabel}>{section.label}</span>
              {section.itens.map((item) => {
                const Icone = item.icon
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.end}
                    onClick={fecharMenu}
                    className={({ isActive }) =>
                      isActive ? `${nav.navLink} ${nav.navLinkActive}` : nav.navLink
                    }
                  >
                    <Icone size={17} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className={nav.sidebarFooter}>
          <AuthActions />
          <button
            type="button"
            onClick={toggle}
            className={nav.themeToggle}
            aria-label={`Trocar para tema ${theme === 'dark' ? 'claro' : 'escuro'}`}
          >
            {theme === 'dark' ? (
              <IconSun size={16} aria-hidden="true" />
            ) : (
              <IconMoon size={16} aria-hidden="true" />
            )}
            <span>{theme === 'dark' ? 'Tema claro' : 'Tema escuro'}</span>
          </button>
        </div>
      </aside>

      {menuAberto ? (
        <div className={nav.scrim} aria-hidden="true" onClick={fecharDrawer} />
      ) : null}

      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setMenuAberto(true)}
            className={styles.menuToggle}
            aria-label="Abrir menu de navegação"
            aria-expanded={menuAberto}
            aria-controls="primary-navigation"
          >
            <IconMenu2 size={20} aria-hidden="true" />
          </button>

          <div className={styles.context}>
            {ativo ? (
              <>
                <span className={styles.contextEyebrow}>{ativo.section.label}</span>
                <span className={styles.contextTitle}>{ativo.item.label}</span>
              </>
            ) : null}
          </div>

          <span
            data-testid="saved-badge"
            data-saved-visible={String(savedVisible)}
            className={`${styles.savedBadge} ${savedVisible ? styles.savedBadgeVisible : ''}`}
          >
            <span className={styles.savedDot} aria-hidden="true" />
            Salvo
          </span>
        </header>

        <main id="conteudo" className={styles.main}>
          <Outlet context={{ showSavedBadge }} />
        </main>
      </div>
    </div>
  )
}
