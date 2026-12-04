import { Children, isValidElement, type ReactElement, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { PageComparativo } from '@/pdf/pages/PageComparativo'
import { PAGE_COMPARATIVO_STYLES } from '@/pdf/pages/PageComparativo.styles'
import { PDF_THEME, PRINT_THEME } from '@/pdf/styles'
import { calcularTotais } from '@/utils/calculo'
import { makeConfig, makeOrcamento, makeState } from '../../helpers'

type Achado = { elemento: ReactElement<{ style?: unknown; children?: ReactNode }>; caminho: unknown[] }

// Percorre a árvore devolvida pela página (sem renderizar o PDF) guardando o
// estilo de cada ancestral, para saber *onde* um elemento foi colocado.
function percorrer(no: ReactNode, caminho: unknown[], achados: Achado[]): Achado[] {
  Children.forEach(no, (filho) => {
    if (!isValidElement<{ style?: unknown; children?: ReactNode }>(filho)) return
    achados.push({ elemento: filho, caminho })
    percorrer(filho.props.children, [...caminho, filho.props.style], achados)
  })
  return achados
}

function montarPagina(theme: typeof PDF_THEME) {
  const state = makeState({ deslocamento: { ativo: true, valor: 150 } })
  const config = makeConfig()
  const opts = { precos: config.pdf.precos, adicionais: config.pdf.adicionais }
  const totais = {
    premium: calcularTotais('premium', state, opts),
    livreBebida: calcularTotais('livre-bebida', state, opts),
    livreSemBebida: calcularTotais('livre-sem-bebida', state, opts),
    unidade: calcularTotais('unidade', state, opts),
  }
  const pagina = PageComparativo({
    orcamento: makeOrcamento({ deslocamento: { ativo: true, valor: 150 } }),
    totais,
    validadeISO: '2026-10-05T12:00:00.000Z',
    config,
    theme,
  })
  return percorrer(pagina, [], [])
}

const selos = (achados: Achado[]) =>
  achados.filter(({ elemento }) => elemento.props.children === 'RECOMENDADO')

// PAMP-327: no colorido o selo volta a ficar sobre a foto (era o que poupava
// ~22 pt do card do Premium); no P&B não há foto, então ele fica no corpo.
describe('selo RECOMENDADO do comparativo', () => {
  it('colorido: aparece uma vez, sobre a imagem do Premium', () => {
    const styles = PAGE_COMPARATIVO_STYLES.color
    const achados = montarPagina(PDF_THEME)
    const [selo, ...resto] = selos(achados)

    expect(resto).toHaveLength(0)
    expect(selo?.caminho).toContain(styles.cardImageWrap)
    expect(selo?.caminho).not.toContain(styles.cardBody)
  })

  it('P&B: aparece uma vez, no corpo do card, e não há imagens', () => {
    const styles = PAGE_COMPARATIVO_STYLES.print
    const achados = montarPagina(PRINT_THEME)
    const [selo, ...resto] = selos(achados)

    expect(resto).toHaveLength(0)
    expect(selo?.caminho).toContain(styles.cardBody)
    expect(selo?.caminho).not.toContain(styles.cardImageWrap)
    expect(achados.filter(({ elemento }) => elemento.props.style === styles.cardImage)).toHaveLength(0)
  })

  it('o selo sobre a imagem não ocupa altura no fluxo do card', () => {
    const { cardBadgeSobreImagem } = PAGE_COMPARATIVO_STYLES.color
    expect(cardBadgeSobreImagem.position).toBe('absolute')
  })
})
