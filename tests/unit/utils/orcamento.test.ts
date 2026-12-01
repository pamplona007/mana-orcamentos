import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { assinaturaOrcamento, statusDoOrcamento } from '@/utils/orcamento'
import { makeState } from '../../helpers'

const AGORA = new Date('2026-10-03T12:00:00.000Z')

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(AGORA)
})

afterEach(() => {
  vi.useRealTimers()
})

function iso(ms: number): string {
  return new Date(ms).toISOString()
}

describe('assinaturaOrcamento', () => {
  // Regressão (PAMP-232 #16): a assinatura muda quando qualquer campo do
  // orçamento muda, não só nome/data.
  it('é estável para o mesmo estado e muda com convidados/desconto/deslocamento', () => {
    const base = makeState()

    expect(assinaturaOrcamento(base)).toBe(assinaturaOrcamento(makeState()))
    expect(assinaturaOrcamento(base)).not.toBe(
      assinaturaOrcamento(makeState({ convidados: { adultos: 30, criancas0a4: 0, criancas5a9: 0 } })),
    )
    expect(assinaturaOrcamento(base)).not.toBe(
      assinaturaOrcamento(makeState({ desconto: { tipo: 'percentual', valor: 10 } })),
    )
    expect(assinaturaOrcamento(base)).not.toBe(
      assinaturaOrcamento(makeState({ deslocamento: { ativo: true, valor: 150 } })),
    )
  })
})

describe('statusDoOrcamento', () => {
  it('recém-criado é Rascunho', () => {
    const status = statusDoOrcamento(
      { criadoEm: iso(AGORA.getTime() - 60_000) },
      iso(AGORA.getTime() + 48 * 3_600_000),
    )
    expect(status).toEqual({ label: 'Rascunho', tone: 'fresh' })
  })

  it('criado há mais de 5 min e dentro da validade é Válido', () => {
    const status = statusDoOrcamento(
      { criadoEm: iso(AGORA.getTime() - 10 * 60_000) },
      iso(AGORA.getTime() + 48 * 3_600_000),
    )
    expect(status).toEqual({ label: 'Válido', tone: 'ok' })
  })

  it('fronteira de 5 min: exatamente 5 min deixa de ser Rascunho', () => {
    const status = statusDoOrcamento(
      { criadoEm: iso(AGORA.getTime() - 5 * 60_000) },
      iso(AGORA.getTime() + 3_600_000),
    )
    expect(status.label).toBe('Válido')
  })

  it('validade vencida é Expirado', () => {
    const status = statusDoOrcamento(
      { criadoEm: iso(AGORA.getTime() - 60 * 60_000) },
      iso(AGORA.getTime() - 1),
    )
    expect(status).toEqual({ label: 'Expirado', tone: 'expired' })
  })

  it('expirado tem precedência sobre Válido', () => {
    const status = statusDoOrcamento(
      { criadoEm: iso(AGORA.getTime() - 10 * 60_000) },
      iso(AGORA.getTime() - 3_600_000),
    )
    expect(status.label).toBe('Expirado')
  })
})
