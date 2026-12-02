import { Link } from 'react-router-dom'
import { useAreaAtiva } from '@/hooks/useAreaAtiva'
import type { TipoOrcamento } from '@/types/orcamento'
import styles from './styles.module.scss'

type HistoryEmptyProps = {
  tipo?: TipoOrcamento
}

export function HistoryEmpty({ tipo }: HistoryEmptyProps = {}) {
  const dentroDaArea = useAreaAtiva()
  const Titulo = dentroDaArea ? 'h2' : 'h1'
  const preview = tipo === 'ilha' ? '/ilha/preview' : '/rodizio/preview'
  const rotulo = tipo === 'ilha' ? 'Ilha de pizzas' : tipo === 'rodizio' ? 'rodízio em casa' : null

  return (
    <div className={styles.empty}>
      <Titulo className={styles.emptyTitle}>Histórico vazio</Titulo>
      <p className={styles.emptyText}>
        Orçamentos salvos aparecem aqui.
        {rotulo ? ` Nenhum orçamento de ${rotulo} ainda.` : ''} Vá para a aba{' '}
        <strong>Preview</strong> e clique em <strong>Salvar</strong> para arquivar o orçamento
        atual.
      </p>
      <Link to={preview} className={styles.emptyLink}>
        Ir para o Preview
      </Link>
    </div>
  )
}
