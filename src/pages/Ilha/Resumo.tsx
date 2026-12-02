import { useIlha } from '@/hooks/useIlha'
import { useConfig } from '@/hooks/useConfig'
import { formatBRL } from '@/utils/money'
import styles from './resumo.module.scss'

export function IlhaResumo() {
  const { totais } = useIlha()
  const { config } = useConfig()
  const pctDesconto = Math.round(config.pdf.adicionais.descontoAvista * 100)
  const parcelas = config.pdf.adicionais.parcelas

  return (
    <section className={styles.card} aria-label="Resumo do orçamento">
      <h2 className={styles.titulo}>Resumo</h2>

      <ul className={styles.linhas}>
        {totais.itens.length === 0 && totais.pacotes.length === 0 ? (
          <li className={styles.vazio}>Nenhum item selecionado.</li>
        ) : (
          totais.itens.map((item) => (
            <li key={item.rotulo} className={styles.linha}>
              <span className={styles.linhaRotulo}>
                {item.rotulo} <span className={styles.qtd}>×{item.quantidade}</span>
              </span>
              <span className={styles.linhaValor}>{formatBRL(item.total)}</span>
            </li>
          ))
        )}
        {totais.pacotes.length > 0 ? (
          <>
            <li className={styles.subtitulo}>Pacotes extras</li>
            {totais.pacotes.map((pacote) => (
              <li key={pacote.rotulo} className={styles.linha}>
                <span className={styles.linhaRotulo}>
                  {pacote.rotulo} <span className={styles.qtd}>×{pacote.quantidade}</span>
                </span>
                <span className={styles.linhaValor}>{formatBRL(pacote.total)}</span>
              </li>
            ))}
          </>
        ) : null}
      </ul>

      <div className={styles.divisor} />

      <div className={styles.linha}>
        <span>Subtotal</span>
        <span>{formatBRL(totais.subtotal)}</span>
      </div>
      {totais.deslocamento > 0 ? (
        <div className={styles.linha}>
          <span>Deslocamento</span>
          <span>{formatBRL(totais.deslocamento)}</span>
        </div>
      ) : null}
      {totais.descontoAplicado > 0 ? (
        <div className={styles.linha}>
          <span>Desconto</span>
          <span>−{formatBRL(totais.descontoAplicado)}</span>
        </div>
      ) : null}

      <div className={styles.totalLinha}>
        <span>Total</span>
        <span className={styles.totalValor} data-testid="ilha-total">
          {formatBRL(totais.total)}
        </span>
      </div>
      <p className={styles.condicao}>
        À vista no Pix com {pctDesconto}% de desconto: <strong>{formatBRL(totais.totalAvista)}</strong>
      </p>
      <p className={styles.condicao}>
        ou {parcelas}x de <strong>{formatBRL(totais.parcela10x)}</strong> no cartão
      </p>
    </section>
  )
}
