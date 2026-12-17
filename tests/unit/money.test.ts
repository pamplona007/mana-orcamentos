import { describe, it, expect } from 'vitest'
import {
  arredondarCentavos,
  formatBRL,
  formatBRLCompact,
  formatCentavos,
  parseBRL,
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

describe('arredondarCentavos', () => {
  // PAMP-334: meio centavo sobe, como o formatBRL exibe. Math.round(x * 100)
  // derruba 264,715 para 264,71 por causa do ponto flutuante.
  it('arredonda meio centavo para cima, como o valor exibido', () => {
    expect(arredondarCentavos(264.715)).toBe(264.72)
    expect(arredondarCentavos(1.005)).toBe(1.01)
    expect(arredondarCentavos(0.285)).toBe(0.29)
  })

  it('mantém valores já em centavos e sem ruído de ponto flutuante', () => {
    expect(arredondarCentavos(176.39999999999998)).toBe(176.4)
    expect(arredondarCentavos(259.57000000000005)).toBe(259.57)
    expect(arredondarCentavos(0)).toBe(0)
  })
})
