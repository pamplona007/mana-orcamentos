import { describe, expect, it } from 'vitest'
import pageUnidade from '@/pdf/pages/PageUnidade.tsx?raw'
import pageUnidadeStyles from '@/pdf/pages/PageUnidade.styles.ts?raw'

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
