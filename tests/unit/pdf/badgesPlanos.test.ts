import { describe, expect, it } from 'vitest'
import pageComparativo from '@/pdf/pages/PageComparativo.tsx?raw'
import pageUnidade from '@/pdf/pages/PageUnidade.tsx?raw'
import { PLANO_POR_ID } from '@/services/planos'

// PAMP-304: os badges de uso ideal saem do copy dos planos, não de literais
// nas páginas do PDF. Se o badge for removido da página, estes testes falham.
describe('badges de uso ideal no PDF do rodízio', () => {
  it('o comparativo renderiza o uso ideal de cada plano', () => {
    expect(pageComparativo).toContain('plano.usoIdeal')
    expect(pageComparativo).toContain('styles.usoIdealBadge')
    expect(pageComparativo).toContain('styles.usoIdealText')
  })

  it('o comparativo não repete os textos como literal', () => {
    expect(pageComparativo).not.toContain('ideal para eventos corporativos')
    expect(pageComparativo).not.toContain('ideal para aniversários')
  })

  it('a página do plano 4 renderiza o uso ideal do plano unidade', () => {
    expect(pageUnidade).toContain('PLANO_POR_ID.unidade.usoIdeal')
    expect(pageUnidade).toContain('styles.usoIdealBadge')
    expect(pageUnidade).toContain('styles.usoIdealText')
    expect(pageUnidade).not.toContain('ideal para eventos com outras opções')
  })

  it('os três textos existem nos planos correspondentes', () => {
    expect(PLANO_POR_ID.premium.usoIdeal).toContain('corporativos')
    expect(PLANO_POR_ID['livre-bebida'].usoIdeal).toBe('ideal para aniversários')
    expect(PLANO_POR_ID.unidade.usoIdeal).toContain('buffets')
  })

  it('o badge RECOMENDADO do Premium continua no comparativo', () => {
    expect(pageComparativo).toContain('plano.badge')
    expect(pageComparativo).toContain('RECOMENDADO')
    expect(PLANO_POR_ID.premium.badge).toBe('RECOMENDADO')
  })
})
