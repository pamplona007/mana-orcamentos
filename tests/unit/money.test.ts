import { describe, it, expect } from 'vitest'
import {
  applyDescontoAvista,
  distribuirParcelas,
  formatBRL,
  formatBRLCompact,
  formatCentavos,
  parseBRL,
  roundParcela,
} from '@/utils/money'

const norm = (s: string) => s.replace(/\u00a0/g, ' ')

describe('formatBRL', () => {
  it('formata valores inteiros com centavos zero', () => {
    expect(norm(formatBRL(100))).toBe('R$ 100,00')
  })

  it('formata valores com centavos', () => {
    expect(norm(formatBRL(2497.5))).toBe('R$ 2.497,50')
  })

  it('formata zero', () => {
    expect(norm(formatBRL(0))).toBe('R$ 0,00')
  })

  it('formata valores grandes', () => {
    expect(norm(formatBRL(1234567.89))).toBe('R$ 1.234.567,89')
  })
})

describe('formatBRLCompact', () => {
  it('omite o prefixo R$', () => {
    expect(formatBRLCompact(2497.5)).toBe('2.497,50')
  })
})

describe('formatCentavos', () => {
  it('formata parte inteira e decimal sem pontuação de milhar', () => {
    expect(formatCentavos(2497.5)).toBe('2497,50')
  })
})

describe('parseBRL', () => {
  it('parse formato completo', () => {
    expect(parseBRL('R$ 2.497,50')).toBe(2497.5)
  })

  it('parse formato simples', () => {
    expect(parseBRL('2497,50')).toBe(2497.5)
  })

  it('devolve null para string vazia (entrada sem valor)', () => {
    expect(parseBRL('')).toBeNull()
  })

  // Regressão (PAMP-232 #3): texto inválido não pode virar "R$ 0,00".
  it('devolve null para string inválida', () => {
    expect(parseBRL('abc')).toBeNull()
  })
})

describe('roundParcela', () => {
  it('arredonda para 2 casas decimais', () => {
    expect(roundParcela(2940, 10)).toBe(294)
  })

  it('arredonda metade para cima (banker\'s rounding não usado)', () => {
    expect(roundParcela(1398, 10)).toBe(139.8)
  })
})

describe('distribuirParcelas', () => {
  it('fecha o total quando o valor não é divisível', () => {
    const { parcela, ultimaParcela } = distribuirParcelas(10, 3)

    expect(parcela).toBe(3.33)
    expect(ultimaParcela).toBe(3.34)
    expect(parcela * 2 + ultimaParcela).toBe(10)
  })

  it('mantém a última igual às demais quando o total é divisível', () => {
    expect(distribuirParcelas(2940, 10)).toEqual({ parcela: 294, ultimaParcela: 294 })
  })

  it('devolve uma única parcela igual ao total', () => {
    expect(distribuirParcelas(1650, 1)).toEqual({ parcela: 1650, ultimaParcela: 1650 })
  })
})

describe('applyDescontoAvista', () => {
  it('aplica 15% de desconto', () => {
    expect(applyDescontoAvista(2940, 0.15)).toBe(2499)
  })

  it('retorna o mesmo valor com desconto zero', () => {
    expect(applyDescontoAvista(1000, 0)).toBe(1000)
  })
})
