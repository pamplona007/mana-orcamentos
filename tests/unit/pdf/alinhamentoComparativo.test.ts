import { describe, expect, it } from 'vitest'
import { usoIdealStyles, PDF_THEME, PRINT_THEME } from '@/pdf/styles'
import { PAGE_COMPARATIVO_STYLES } from '@/pdf/pages/PageComparativo.styles'
import pageComparativo from '@/pdf/pages/PageComparativo.tsx?raw'

// PAMP-327: o Plano 3 não tem `usoIdeal`. Sem reservar o espaço do badge, o
// bloco de preço dele sobe ~26 pt em relação ao do Plano 2 e a linha "À VISTA"
// fica desnivelada. O slot vazio tem de ocupar exatamente a altura do badge.
const VARIANTES = [
  { nome: 'colorido', theme: PDF_THEME, outlined: false },
  { nome: 'preto e branco', theme: PRINT_THEME, outlined: true },
] as const

describe('alinhamento dos preços no comparativo', () => {
  describe.each(VARIANTES)('variante $nome', ({ theme, outlined }) => {
    it('o slot do badge mede o mesmo que o badge (texto + padding + borda)', () => {
      const { badge, text, slot } = usoIdealStyles(theme, outlined)
      const borda = 'borderWidth' in badge ? badge.borderWidth : 0
      const alturaBadge = text.fontSize * text.lineHeight + badge.paddingVertical * 2 + borda * 2

      expect(slot.height).toBeCloseTo(alturaBadge, 5)
    })

    it('o slot do comparativo tem a mesma altura e margem do badge do comparativo', () => {
      const styles = PAGE_COMPARATIVO_STYLES[theme.variant]
      const { usoIdealBadge, usoIdealSlot } = styles

      expect(usoIdealSlot.height).toBe(usoIdealStyles(theme, outlined).slot.height)
      expect(usoIdealSlot.marginBottom).toBe(usoIdealBadge.marginBottom)
    })
  })

  it('o badge do P&B é 1 pt mais alto que o do colorido (borda) e o slot acompanha', () => {
    const colorido = usoIdealStyles(PDF_THEME, false).slot.height
    const pretoBranco = usoIdealStyles(PRINT_THEME, true).slot.height

    expect(pretoBranco - colorido).toBeCloseTo(1, 5)
  })

  it('o comparativo reserva o slot nos cards sem uso ideal', () => {
    expect(pageComparativo).toMatch(
      /plano\.usoIdeal \? \([\s\S]*?styles\.usoIdealBadge[\s\S]*?\) : \(\s*<View style=\{styles\.usoIdealSlot\} \/>\s*\)/,
    )
  })
})
