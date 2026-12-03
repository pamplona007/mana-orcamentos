import { describe, expect, it } from 'vitest'
import pageComparativo from '@/pdf/pages/PageComparativo.tsx?raw'
import pageUnidade from '@/pdf/pages/PageUnidade.tsx?raw'
import pageIlhaItens from '@/pdf/pages/PageIlhaItens.tsx?raw'
import resumoIlha from '@/pages/Ilha/Resumo.tsx?raw'

// PAMP-305: o texto visível deixa de anunciar o percentual do desconto Pix.
// O desconto continua sendo aplicado ao valor — só a menção ao percentual saiu.
describe('texto do desconto Pix nas páginas', () => {
  it('não mostra o percentual de desconto no comparativo de planos', () => {
    expect(pageComparativo).toContain('À vista')
    expect(pageComparativo).not.toMatch(/% de desconto/)
    expect(pageComparativo).not.toMatch(/desconto.*\{pctDesconto\}/)
  })

  it('não mostra o percentual de desconto na página do plano 4', () => {
    expect(pageUnidade).toContain('À vista no Pix')
    expect(pageUnidade).not.toMatch(/% de desconto/)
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
