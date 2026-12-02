import { Link } from 'react-router-dom'
import { useAreaAtiva } from '@/hooks/useAreaAtiva'
import styles from './styles.module.scss'

export function HistoryEmpty() {
  const dentroDaArea = useAreaAtiva()
  const Titulo = dentroDaArea ? 'h2' : 'h1'

  return (
    <div className={styles.empty}>
      <Titulo className={styles.emptyTitle}>Histórico vazio</Titulo>
      <p className={styles.emptyText}>
        Orçamentos salvos aparecem aqui. Vá para a aba <strong>Preview</strong> e clique em{' '}
        <strong>Salvar</strong> para arquivar o orçamento atual.
      </p>
      <Link to="/preview" className={styles.emptyLink}>
        Ir para o Preview
      </Link>
    </div>
  )
}
