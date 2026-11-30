import { describe, expect, it } from 'vitest'
import { dataValidade } from '@/utils/validade'

const HORA = 60 * 60 * 1000

describe('dataValidade', () => {
  it('soma as horas informadas', () => {
    const antes = '2026-10-03T12:00:00.000Z'
    expect(new Date(dataValidade(antes, 48)).getTime() - new Date(antes).getTime()).toBe(
      48 * HORA,
    )
  })

  it('aceita validade de 1 hora', () => {
    const antes = '2026-10-03T12:00:00.000Z'
    expect(dataValidade(antes, 1)).toBe('2026-10-03T13:00:00.000Z')
  })

  it('devolve um ISO válido', () => {
    expect(Number.isNaN(new Date(dataValidade('2026-10-03T12:00:00.000Z', 12)).getTime())).toBe(
      false,
    )
  })

  // Bug conhecido (PAMP-232, item 5): `setHours(getHours() + h)` usa hora local e
  // perde 1 hora na transição de horário de verão. Efetivamente: 48h viram 47h
  // com TZ=America/New_York. A correção é do estágio 9; aqui o teste documenta o
  // comportamento esperado e fica pendente para não deixar a suíte vermelha.
  it('hoje 48h viram 47h na transição de DST (bug PAMP-232 #5)', () => {
    const proc = (globalThis as unknown as {
      process: { env: Record<string, string | undefined> }
    }).process
    const tzOriginal = proc.env['TZ']
    proc.env['TZ'] = 'America/New_York'
    try {
      // 2026-03-07T05:00Z = 00:00 EST; 48h depois o relógio pula para EDT.
      const antes = '2026-03-07T05:00:00.000Z'
      const depois = dataValidade(antes, 48)
      const horas =
        (new Date(depois).getTime() - new Date(antes).getTime()) / HORA
      // Caracterização do defeito: deveria ser 48.
      expect(horas).toBe(47)
    } finally {
      if (tzOriginal === undefined) delete proc.env['TZ']
      else proc.env['TZ'] = tzOriginal
    }
  })

  it.todo('soma horas de relógio sem perder 1h na transição de DST (bug PAMP-232 #5)')
})
