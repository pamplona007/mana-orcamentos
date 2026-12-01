import { describe, expect, it } from 'vitest'
import {
  applyDescontoAvista,
  formatBRL,
  formatBRLCompact,
  formatCentavos,
  parseBRL,
  roundParcela,
} from '@/utils/money'

const norm = (s: string) => s.replace(/\u00a0/g, ' ')

describe('formatCentavos: casos de borda', () => {
  it('formata zero', () => {
    expect(formatCentavos(0)).toBe('0,00')
  })

  it('não usa separador de milhar', () => {
    expect(formatCentavos(1234567.89)).toBe('1234567,89')
  })

  it('mantém duas casas nos centavos', () => {
    expect(formatCentavos(1.25)).toBe('1,25')
    expect(formatCentavos(2.5)).toBe('2,50')
  })

  it('formata valores negativos com o sinal correto', () => {
    expect(formatCentavos(-1.5)).toBe('-1,50')
    expect(formatCentavos(-0.5)).toBe('-0,50')
    expect(formatCentavos(-1234.56)).toBe('-1234,56')
  })
})

describe('parseBRL: casos de borda', () => {
  it('remove o prefixo R$ e símbolos', () => {
    expect(parseBRL('R$ 1.234,56')).toBe(1234.56)
  })

  it('aceita apenas dígitos', () => {
    expect(parseBRL('100')).toBe(100)
  })

  it('trata o ponto como separador de milhar no formato pt-BR', () => {
    expect(parseBRL('1.000')).toBe(1000)
  })

  it('devolve números negativos quando o sinal está presente', () => {
    expect(parseBRL('-5,00')).toBe(-5)
  })

  it('interpreta o ponto como decimal quando não há vírgula', () => {
    expect(parseBRL('12.5')).toBe(12.5)
    expect(parseBRL('0.99')).toBe(0.99)
    expect(parseBRL('R$ 12.50')).toBe(12.5)
  })
})

describe('roundParcela: total não divisível', () => {
  it('arredonda para duas casas', () => {
    expect(roundParcela(1650, 7)).toBe(235.71)
  })

  it('perde centavos quando o total não é divisível (documenta PAMP-232 #4)', () => {
    const parcela = roundParcela(10, 3)
    expect(parcela).toBe(3.33)
    expect(parcela * 3).toBeCloseTo(9.99, 2)
  })

  it('valor exato permanece exato', () => {
    expect(roundParcela(2940, 10)).toBe(294)
  })
})

describe('applyDescontoAvista: casos de borda', () => {
  it('desconto de 100% zera o total', () => {
    expect(applyDescontoAvista(1000, 1)).toBe(0)
  })

  it('arredonda o resultado para duas casas', () => {
    expect(applyDescontoAvista(100, 0.333)).toBe(66.7)
  })

  it('aplica o desconto configurado de 15%', () => {
    expect(applyDescontoAvista(1650, 0.15)).toBe(1402.5)
  })

  it('mantém o total com desconto zero', () => {
    expect(applyDescontoAvista(2940, 0)).toBe(2940)
  })
})

describe('formatBRL e formatBRLCompact: equivalência', () => {
  it('formatBRL equivale a "R$ " + formatBRLCompact', () => {
    const valor = 1234.5
    expect(norm(formatBRL(valor))).toBe(`R$ ${formatBRLCompact(valor)}`)
  })
})
