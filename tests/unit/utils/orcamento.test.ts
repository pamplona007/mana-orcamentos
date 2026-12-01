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
    // A data do orçamento é a base da validade: mudá-la invalida o snapshot.
    expect(assinaturaOrcamento(base)).not.toBe(
      assinaturaOrcamento(makeState({ criadoEm: iso(AGORA.getTime() - 3_600_000) })),
    )
  })
})

describe('statusDoOrcamento', () => {
  // Decisão PAMP-267 #4: não existe mais "Rascunho"; só Válido/Expirado.
  it('dentro da validade é Válido', () => {
    expect(statusDoOrcamento(iso(AGORA.getTime() + 48 * 3_600_000))).toEqual({
      label: 'Válido',
      tone: 'ok',
    })
  })

  it('recém-criado já é Válido (sem janela de Rascunho)', () => {
    expect(statusDoOrcamento(iso(AGORA.getTime() + 60_000)).label).toBe('Válido')
  })

  it('validade vencida é Expirado', () => {
    expect(statusDoOrcamento(iso(AGORA.getTime() - 1))).toEqual({
      label: 'Expirado',
      tone: 'expired',
    })
  })
})
