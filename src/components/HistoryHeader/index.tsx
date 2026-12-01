import { IconSearch } from '@tabler/icons-react'
import { useAreaAtiva } from '@/hooks/useAreaAtiva'
import styles from './styles.module.scss'

type HistoryHeaderProps = {
  total: number
  busca: string
  onBuscaChange: (busca: string) => void
}

export function HistoryHeader({ total, busca, onBuscaChange }: HistoryHeaderProps) {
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
    </header>
  )
}
