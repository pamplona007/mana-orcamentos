import { Outlet, NavLink, Link } from 'react-router-dom'
import { IconSun, IconMoon, IconLogout, IconMenu2, IconX } from '@tabler/icons-react'
import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import styles from './styles.module.scss'
import nav from './nav.module.scss'
import { useTheme } from '@/hooks/useTheme'
import { AuthContext } from '@/contexts/authContext'
import { itensOrdenados, sectionsOrdenadas } from '@/config/navigation'

const SAVED_BADGE_DURATION_MS = 1600

type AppShellProps = {
  initialShowSavedBadge?: boolean
}

export type AppShellCtx = { showSavedBadge: () => void }

/**
 * Usuário logado + sair. Lê o contexto direto (sem o hook que lança) para o
 * AppShell continuar renderizável isolado em testes. O rascunho é limpo pelo
 * `OrcamentoProvider` quando o `user` vira nulo — inclusive em logout externo.
 */
function AuthActions() {
  const auth = useContext(AuthContext)

  if (!auth?.user) return null

  const { user, signOut } = auth

  const sair = async () => {
    try {
      await signOut()
    } catch {
      // Falha ao encerrar a sessão: mantém o usuário logado e o rascunho.
    }
  }

  return (
    <div className={nav.account}>
      <span className={nav.accountEmail} title={user.email ?? undefined}>
        {user.email}
      </span>
      <button
        type="button"
        onClick={() => void sair()}
        className={nav.signOut}
        aria-label="Sair da conta"
      >
        <IconLogout size={16} aria-hidden="true" />
        <span>Sair</span>
      </button>
    </div>
  )
}

export function AppShell({ initialShowSavedBadge = false }: AppShellProps = {}) {
  const { theme, toggle } = useTheme()
  const auth = useContext(AuthContext)
  const [savedVisible, setSavedVisible] = useState(initialShowSavedBadge)
  const [menuAberto, setMenuAberto] = useState(false)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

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

  const fecharMenu = useCallback(() => setMenuAberto(false), [])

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
          <img src="/logo-mana.png" alt="" width={66} height={44} className={styles.brandImage} />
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
          <nav
            id="primary-navigation"
            className={`${nav.nav} ${menuAberto ? nav.navOpen : ''}`}
            aria-label="Navegação principal"
          >
            {secoes.map((section) => (
              <div
                key={section.id}
                className={nav.navGroup}
                role="group"
                aria-label={section.label}
              >
                <span className={nav.navGroupLabel}>{section.label}</span>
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
                      <Icone size={15} aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}
              </div>
            ))}
          </nav>

          <AuthActions />

          <button
            type="button"
            onClick={toggle}
            className={`${nav.navLink} ${nav.themeToggle}`}
            aria-label={`Trocar para tema ${theme === 'dark' ? 'claro' : 'escuro'}`}
          >
            {theme === 'dark' ? (
              <IconSun size={16} aria-hidden="true" />
            ) : (
              <IconMoon size={16} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuAberto((aberto) => !aberto)}
            className={nav.menuToggle}
            aria-label={menuAberto ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
            aria-expanded={menuAberto}
            aria-controls="primary-navigation"
          >
            {menuAberto ? (
              <IconX size={20} aria-hidden="true" />
            ) : (
              <IconMenu2 size={20} aria-hidden="true" />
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
