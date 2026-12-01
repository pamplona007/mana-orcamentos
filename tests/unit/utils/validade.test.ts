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

  // Regressão (PAMP-262 / PAMP-232 item 5): `setHours(getHours() + h)` usava hora
  // local e perdia 1h na transição de horário de verão. A soma agora é feita em
  // tempo absoluto, então 48h continuam 48h mesmo com TZ=America/New_York.
  it('soma 48 horas reais mesmo na transição de DST', () => {
    const proc = (globalThis as unknown as {
      process: { env: Record<string, string | undefined> }
    }).process
    const tzOriginal = proc.env['TZ']
    proc.env['TZ'] = 'America/New_York'
    try {
      // 2026-03-07T05:00Z = 00:00 EST; a transição para EDT ocorre no intervalo.
      const antes = '2026-03-07T05:00:00.000Z'
      const depois = dataValidade(antes, 48)
      const horas = (new Date(depois).getTime() - new Date(antes).getTime()) / HORA
      expect(horas).toBe(48)
    } finally {
      if (tzOriginal === undefined) delete proc.env['TZ']
      else proc.env['TZ'] = tzOriginal
    }
  })
})
