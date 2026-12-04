import { describe, expect, it } from 'vitest'
import pageIlhaCapa from '@/pdf/pages/PageIlhaCapa.tsx?raw'
import pageIlhaCatalogo from '@/pdf/pages/PageIlhaCatalogo.tsx?raw'
import pageIlhaItens from '@/pdf/pages/PageIlhaItens.tsx?raw'
import pageIlhaPacotes from '@/pdf/pages/PageIlhaPacotes.tsx?raw'
import pageCondicoes from '@/pdf/pages/PageCondicoes.tsx?raw'
import resumoIlha from '@/pages/Ilha/Resumo.tsx?raw'

// PAMP-329: a Ilha mostra só o valor à vista. O valor parcelado é informado
// pelo atendente — nenhuma tela do app pode voltar a imprimir "Nx de R$ Y".
describe('Ilha — nenhum valor parcelado', () => {
  it('a tabela de itens mantém o à vista e as condições, sem a linha do cartão', () => {
    expect(pageIlhaItens).toContain('À vista no Pix:')
    expect(pageIlhaItens).toContain('Sinal de reserva de 30% no Pix')
    expect(pageIlhaItens).toContain('Orçamento válido até')
    expect(pageIlhaItens).not.toMatch(/x de/)
    expect(pageIlhaItens).not.toMatch(/no cartão/)
  })

  it('o resumo do app mantém só o à vista', () => {
    expect(resumoIlha).toContain('À vista no Pix:')
    expect(resumoIlha).not.toMatch(/x de/)
    expect(resumoIlha).not.toMatch(/no cartão/)
  })

  it('nenhuma página do PDF da Ilha imprime valor parcelado', () => {
    const fontes = [
      pageIlhaCapa,
      pageIlhaItens,
      pageIlhaPacotes,
      pageIlhaCatalogo,
      pageCondicoes,
    ]
    for (const fonte of fontes) {
      expect(fonte).not.toMatch(/x de/)
      expect(fonte).not.toMatch(/no cartão/)
      expect(fonte).not.toMatch(/parcela10x|totalParcelado|ultimaParcela/)
    }
  })

  it('a capa da Ilha continua anunciando o valor à vista', () => {
    expect(pageIlhaCapa).toContain('à vista no Pix')
    expect(pageIlhaCapa).toContain('totais.totalAvista')
  })
})
