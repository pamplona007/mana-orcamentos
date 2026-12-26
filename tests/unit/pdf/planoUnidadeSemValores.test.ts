import { describe, expect, it } from 'vitest'
import { isValidElement, type ReactNode } from 'react'
import pageUnidade from '@/pdf/pages/PageUnidade.tsx?raw'
import pageUnidadeStyles from '@/pdf/pages/PageUnidade.styles.ts?raw'
import { PageUnidade } from '@/pdf/pages/PageUnidade'
import { PAGE_UNIDADE_STYLES } from '@/pdf/pages/PageUnidade.styles'
import { PLANO_POR_ID } from '@/services/planos'
import type { Convidado, State, TotaisPorPlano } from '@/types/orcamento'
import { calcularTotais } from '@/utils/calculo'
import { makeConfig, makeOrcamento, makeState } from '../../helpers'

function textosRenderizados(no: ReactNode): string[] {
  if (typeof no === 'string' || typeof no === 'number') return [String(no)]
  if (Array.isArray(no)) return no.flatMap(textosRenderizados)
  if (isValidElement<{ children?: ReactNode }>(no)) return textosRenderizados(no.props.children)
  return []
}

function totaisDoEstado(state: State): TotaisPorPlano {
  return {
    premium: calcularTotais('premium', state),
    livreBebida: calcularTotais('livre-bebida', state),
    livreSemBebida: calcularTotais('livre-sem-bebida', state),
    unidade: calcularTotais('unidade', state),
  }
}

/** Texto da página do plano 4 como o gerador de PDF o receberia: a árvore de elementos, sem ler o código-fonte. */
function renderizarPlano4(convidados: Convidado, whatsapp?: string): string {
  const state = makeState({ convidados })
  const arvore = PageUnidade({
    orcamento: makeOrcamento({ convidados }),
    totais: totaisDoEstado(state),
    validadeISO: '2026-11-13T12:00:00.000Z',
    config: makeConfig(whatsapp ? { empresa: { whatsapp } } : {}),
  })
  return textosRenderizados(arvore).join('')
}

// PAMP-344: a página do plano 4 volta ao texto de antes do PAMP-339 (história,
// pizzas sugeridas e uso ideal), sem nenhum valor em reais. A orientação é
// pedir um orçamento próprio para contratar o plano.
describe('página do plano 4 sem valores', () => {
  it('não importa nem exibe valores monetários, tabela de preços ou total', () => {
    expect(pageUnidade).not.toMatch(/R\$/)
    expect(pageUnidade).not.toMatch(/pdfFormatBRL|formatBRL|totalAvista|precoPessoaUsado/)
    expect(pageUnidade).not.toMatch(/GRUPOS_ILHA|precoTextoItemIlha|regraBebidaLivreTexto/)
    expect(pageUnidade).not.toContain('Tabela de preços')
    expect(pageUnidade).not.toContain('Preço por pizza')
    expect(pageUnidade).not.toContain('Total estimado')
    expect(pageUnidade).not.toContain('À vista no Pix')
  })

  it('mantém a história, a quantidade sugerida e o uso ideal do plano', () => {
    expect(pageUnidade).toContain('Você controla a quantidade, a gente mantém o forno aceso')
    expect(pageUnidade).toContain('Como funciona')
    expect(pageUnidade).toContain('Pizzas sugeridas')
    expect(pageUnidade).toContain('pessoasPorPizzaTexto()')
    expect(pageUnidade).toContain('PLANO_POR_ID.unidade.usoIdeal')
    expect(pageUnidade).toContain('styles.usoIdealBadge')
  })

  it('orienta o cliente a pedir orçamento próprio para contratar o plano 4', () => {
    expect(pageUnidade).toContain('Quer o plano 4?')
    expect(pageUnidade).toContain('peça um orçamento próprio')
    expect(pageUnidade).toContain('config.empresa.whatsapp')
    expect(pageUnidade).toContain('wrap={false}')
  })

  it('não declara estilos de valores nem da tabela da Ilha', () => {
    expect(pageUnidadeStyles).not.toMatch(/\bcallout|metaPixValue|tabela|grupo|linha|preco\b/)
    expect(pageUnidadeStyles).toContain('aviso')
    expect(pageUnidadeStyles).toContain('metaRow')
  })
})

describe('texto renderizado da página do plano 4', () => {
  const convidados: Convidado = { adultos: 10, criancas0a4: 1, criancas5a9: 2 }

  it('não renderiza valor em reais, total nem selo de Pix', () => {
    const texto = renderizarPlano4(convidados)

    expect(texto).not.toMatch(/R\$/)
    expect(texto).not.toMatch(/Total estimado|À vista|Preço por pizza|Pix/)
  })

  it('mostra convidados, adultos equivalentes e pizzas sugeridas do orçamento', () => {
    const texto = renderizarPlano4(convidados)

    expect(texto).toContain('sugerimos 7 pizzas')
    expect(texto).toContain('11 adultos equiv.')
    expect(texto).toContain('13 convidados (11 adultos equivalentes)')
  })

  it('mostra a duração do plano que vem de planos.ts no meta e no parágrafo', () => {
    const { duracao } = PLANO_POR_ID.unidade
    const texto = renderizarPlano4(convidados)

    expect(texto).toContain(`Duração${duracao}`)
    expect(texto).toContain(`durante as ${duracao} de serviço`)
  })

  it('pede orçamento próprio e mostra o WhatsApp da configuração', () => {
    const texto = renderizarPlano4(convidados, '(85) 90000-0000')

    expect(texto).toContain('Quer o plano 4?')
    expect(texto).toContain('peça um orçamento próprio')
    expect(texto).toContain('(85) 90000-0000')
  })

  it('ancora o bloco de orçamento próprio no fim da página', () => {
    expect(PAGE_UNIDADE_STYLES.color.storyBlock.flexGrow).toBe(1)
    expect(PAGE_UNIDADE_STYLES.print.storyBlock.flexGrow).toBe(1)
  })
})
