import { describe, expect, it } from 'vitest'
import { MESES, dataParaInput, formatarData, formatarMes, isoDaData } from '@/utils/datas'

describe('MESES', () => {
  it('tem os 12 meses em português', () => {
    expect(MESES).toHaveLength(12)
    expect(MESES[0]).toBe('Janeiro')
    expect(MESES[11]).toBe('Dezembro')
  })
})

describe('formatarMes', () => {
  it('devolve mês por extenso e ano', () => {
    expect(formatarMes('2026-01-15T12:00:00.000Z')).toBe('Janeiro 2026')
    expect(formatarMes('2026-12-01T12:00:00.000Z')).toBe('Dezembro 2026')
  })

  it('usa o fuso local do ISO (meio-dia não cruza o dia)', () => {
    expect(formatarMes('2026-10-03T12:00:00.000Z')).toContain('2026')
  })
})

describe('formatarData', () => {
  it('devolve "A definir" para data vazia', () => {
    expect(formatarData('')).toBe('A definir')
  })

  it('devolve "A definir" para data inválida', () => {
    expect(formatarData('não-é-data')).toBe('A definir')
  })

  it('formata a data por extenso com dia da semana em pt-BR', () => {
    const texto = formatarData('2026-11-15')
    expect(texto).toContain('15')
    expect(texto).toContain('novembro')
    expect(texto).toContain('2026')
    expect(texto).toContain('domingo')
  })

  it('trata data ISO com hora sem deslocar o dia', () => {
    expect(formatarData('2026-11-15T12:00:00.000Z')).toContain('15')
  })
})

describe('dataParaInput / isoDaData', () => {
  // O input nativo exige YYYY-MM-DD; não depender do locale do ICU.
  it('converte ISO em YYYY-MM-DD sem depender de locale', () => {
    expect(dataParaInput('2026-12-01T12:00:00.000Z')).toBe('2026-12-01')
    expect(dataParaInput('2027-01-15T12:00:00.000Z')).toBe('2027-01-15')
  })

  it('devolve vazio para ISO inválido', () => {
    expect(dataParaInput('não-é-data')).toBe('')
  })

  it('faz round-trip de ida e volta preservando o dia escolhido', () => {
    expect(dataParaInput(isoDaData('2027-01-15'))).toBe('2027-01-15')
  })
})
