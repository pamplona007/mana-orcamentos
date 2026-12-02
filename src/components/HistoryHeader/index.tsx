import { IconSearch } from '@tabler/icons-react'
import { useAreaAtiva } from '@/hooks/useAreaAtiva'
import styles from './styles.module.scss'

type FiltroOpcao = { id: string; label: string }

type HistoryHeaderProps = {
  total: number
  busca: string
  onBuscaChange: (busca: string) => void
  /** Filtro por tipo (apenas na lista global). */
  filtro?: string
  onFiltroChange?: (filtro: string) => void
  filtros?: readonly FiltroOpcao[]
}

export function HistoryHeader({
  total,
  busca,
  onBuscaChange,
  filtro,
  onFiltroChange,
  filtros,
}: HistoryHeaderProps) {
  const dentroDaArea = useAreaAtiva()
  const Titulo = dentroDaArea ? 'h2' : 'h1'

  return (
    <header className={styles.header}>
      <div>
        <span className={styles.eyebrow}>Histórico</span>
        <Titulo className={styles.title}>
          {total} {total === 1 ? 'orçamento salvo' : 'orçamentos salvos'}
        </Titulo>
      </div>
      <div className={styles.controls}>
        {filtros && onFiltroChange ? (
          <div className={styles.filtros} role="group" aria-label="Filtrar por tipo de orçamento">
            {filtros.map((opcao) => (
              <button
                key={opcao.id}
                type="button"
                onClick={() => onFiltroChange(opcao.id)}
                aria-pressed={filtro === opcao.id}
                className={
                  filtro === opcao.id
                    ? `${styles.filtroBtn} ${styles.filtroBtnAtivo}`
                    : styles.filtroBtn
                }
              >
                {opcao.label}
              </button>
            ))}
          </div>
        ) : null}
        <label className={styles.search}>
          <IconSearch size={16} aria-hidden="true" />
          <input
            type="search"
            value={busca}
            onChange={(e) => onBuscaChange(e.target.value)}
            placeholder="Buscar por cliente"
            aria-label="Buscar por cliente"
          />
        </label>
      </div>
    </header>
  )
}
