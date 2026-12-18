import { describe, expect, it } from 'vitest'
import pageUnidade from '@/pdf/pages/PageUnidade.tsx?raw'
import pageUnidadeStyles from '@/pdf/pages/PageUnidade.styles.ts?raw'
import pageIlhaCatalogo from '@/pdf/pages/PageIlhaCatalogo.tsx?raw'
import { GRUPOS_ILHA } from '@/services/ilhaCatalogo'

// PAMP-339: a página do plano 4 vira uma amostra do orçamento de pizzas
// individuais (Ilha). Sai a estimativa de pizzas/total e entra a tabela de
// preços dos itens, com a orientação para pedir orçamento do plano 4.
describe('página do plano 4 como amostra de tabela de preços', () => {
  it('usa o catálogo da Ilha, sem estimar quantidades nem total', () => {
    expect(pageUnidade).toContain('GRUPOS_ILHA')
    expect(pageUnidade).toContain('itensPorGrupo')
    expect(pageUnidade).toContain('precoTextoItemIlha')
    expect(pageUnidade).not.toMatch(/totais|validadeISO|orcamento:/)
    expect(pageUnidade).not.toContain('Pizzas sugeridas')
    expect(pageUnidade).not.toContain('Total estimado')
  })

  it('compartilha grupos, preços, regra da bebida e deslocamento com a Ilha, sem cópia', () => {
    for (const pagina of [pageUnidade, pageIlhaCatalogo]) {
      expect(pagina).toContain('GRUPOS_ILHA')
      expect(pagina).toContain('precoTextoItemIlha')
      expect(pagina).toContain('regraBebidaLivreTexto(precos)')
      expect(pagina).toContain('linhasDeslocamentoIlha(')
      expect(pagina).toContain('NOTA_DESLOCAMENTO_ILHA')
      expect(pagina).not.toContain('Cobrado uma vez')
      expect(pagina).not.toMatch(/const GRUPOS\b/)
    }
    expect(GRUPOS_ILHA.map((grupo) => grupo.id)).toEqual(['principais', 'bebidas', 'equipe'])
  })

  it('mostra o deslocamento do plano 4 com título próprio, sem rótulos de região fixos', () => {
    expect(pageUnidade).toContain('Deslocamento no plano 4')
    expect(pageUnidade).not.toContain('Fortaleza / Messejana')
    expect(pageUnidade).not.toContain('Eusébio / Caucaia')
  })

  it('deixa claro que o plano 4 exige orçamento próprio, sem bloco de total', () => {
    expect(pageUnidade).toContain('Quer o plano 4?')
    expect(pageUnidade).toContain('peça um orçamento próprio')
    expect(pageUnidade).toContain('wrap={false}')
  })

  it('não declara estilos de estimativa que deixaram de ser usados', () => {
    expect(pageUnidadeStyles).not.toMatch(/\bcallout\b/)
    expect(pageUnidadeStyles).not.toMatch(/\bmetaRow\b/)
  })
})
