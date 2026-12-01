import { NavLink, Outlet, useOutletContext } from 'react-router-dom'
import { AreaAtivaContext } from '@/contexts/areaContext'
import type { AppShellCtx } from '@/components/AppShell'
import { encontrarArea } from '@/config/navigation'
import styles from './styles.module.scss'

type AreaShellProps = {
  areaId: string
}

/**
 * Layout de uma área aninhada: cabeçalho da área, subnavegação vinda do
 * registro de navegação e `Outlet` para a página filha. O item ativo é
 * marcado pelo próprio `NavLink` (`aria-current="page"`).
 */
export function AreaShell({ areaId }: AreaShellProps) {
  const area = encontrarArea(areaId)
  // Repassa o contexto do AppShell para as páginas da área continuarem
  // enxergando `showSavedBadge` (o Outlet sem contexto o substituiria por
  // `undefined`).
  const appCtx = useOutletContext<AppShellCtx | null>()

  if (!area) {
    throw new Error(`Área de navegação desconhecida: ${areaId}`)
  }

  const subitens = [...(area.children ?? [])].sort((a, b) => a.order - b.order)

  return (
    <div className={styles.area}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <span className={styles.eyebrow}>Área</span>
          <h1 className={styles.title}>{area.label}</h1>
          {area.description ? <p className={styles.description}>{area.description}</p> : null}
        </div>

        <nav className={styles.subnav} aria-label={`Navegação da área ${area.label}`}>
          {subitens.map((item) => {
            const Icone = item.icon
            return (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  isActive ? `${styles.subLink} ${styles.subLinkActive}` : styles.subLink
                }
              >
                <Icone size={15} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </header>

      <div className={styles.content}>
        <AreaAtivaContext.Provider value>
          <Outlet context={appCtx} />
        </AreaAtivaContext.Provider>
      </div>
    </div>
  )
}
