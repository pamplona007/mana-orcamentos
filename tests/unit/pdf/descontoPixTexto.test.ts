import { describe, expect, it } from 'vitest'
import pageComparativo from '@/pdf/pages/PageComparativo.tsx?raw'
import pageUnidade from '@/pdf/pages/PageUnidade.tsx?raw'
import pageIlhaItens from '@/pdf/pages/PageIlhaItens.tsx?raw'
import resumoIlha from '@/pages/Ilha/Resumo.tsx?raw'

// PAMP-330: o preço de tabela é o valor à vista. Nenhuma página do rodízio
// pode voltar a exibir valor parcelado, e nenhum texto visível anuncia
// desconto à vista.
describe('valor à vista direto no PDF', () => {
  it('o comparativo mantém "À vista" e não exibe parcela', () => {
    expect(pageComparativo).toContain('À vista')
    expect(pageComparativo).not.toMatch(/% de desconto/)
    expect(pageComparativo).not.toMatch(/x de/)
    expect(pageComparativo).not.toMatch(/parcela10x|totalParcelado|ultimaParcela/)
  })

  it('a página do plano 4 é uma tabela de preços sem preço por pizza nem total estimado', () => {
    expect(pageUnidade).toContain('Tabela de preços')
    expect(pageUnidade).not.toMatch(/fmtPizza/)
    expect(pageUnidade).not.toMatch(/Cartão:/)
    expect(pageUnidade).not.toMatch(/% de desconto/)
    expect(pageUnidade).not.toMatch(/x de/)
    expect(pageUnidade).not.toMatch(/parcela10x|totalParcelado|ultimaParcela/)
  })

  it('não mostra o percentual de desconto na tabela de itens da Ilha', () => {
    expect(pageIlhaItens).toContain('À vista no Pix:')
    expect(pageIlhaItens).not.toMatch(/% de desconto/)
  })

  it('não mostra o percentual de desconto no resumo lateral da Ilha', () => {
    expect(resumoIlha).toContain('À vista no Pix:')
    expect(resumoIlha).not.toMatch(/% de desconto/)
  })
})
