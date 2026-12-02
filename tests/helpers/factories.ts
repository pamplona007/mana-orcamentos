/**
 * Fábricas compartilhadas dos testes.
 *
 * O estágio 8 (componentes e páginas, PAMP-230) e o estágio 9 (E2E e CI,
 * PAMP-231) reutilizam estes helpers. Toda fábrica parte de um objeto completo
 * e válido e aceita sobrescritas parciais profundas — nunca é preciso montar o
 * objeto inteiro.
 */
import { CONFIG_DEFAULT, type Config } from '@/types/config'
import { ILHA_VAZIA } from '@/services/ilha'
import type { IlhaState, OrcamentoRodizio, State } from '@/types/orcamento'

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends readonly unknown[]
    ? T[P]
    : T[P] extends object
      ? DeepPartial<T[P]>
      : T[P]
}

function mergeProfundo<T>(base: T, overrides?: DeepPartial<T>): T {
  if (overrides === undefined) return structuredClone(base)
  if (Array.isArray(base) || typeof base !== 'object' || base === null) {
    return overrides as T
  }
  const resultado: Record<string, unknown> = { ...(base as Record<string, unknown>) }
  for (const [chave, valor] of Object.entries(overrides as Record<string, unknown>)) {
    const atual = resultado[chave]
    if (
      valor !== null &&
      typeof valor === 'object' &&
      !Array.isArray(valor) &&
      typeof atual === 'object' &&
      atual !== null &&
      !Array.isArray(atual)
    ) {
      resultado[chave] = mergeProfundo(atual, valor as DeepPartial<typeof atual>)
    } else {
      resultado[chave] = valor
    }
  }
  return resultado as T
}

/** Estado completo do editor. Padrão: 25 adultos, parcelado, sem deslocamento. */
export function makeState(overrides: DeepPartial<State> = {}): State {
  return mergeProfundo<State>(
    {
      criadoEm: '2026-10-03T12:00:00.000Z',
      cliente: { nome: '', whatsapp: '' },
      evento: { data: '', cidadeBairro: '', observacoes: '' },
      convidados: { adultos: 25, criancas0a4: 0, criancas5a9: 0 },
      pagamento: 'parcelado',
      desconto: { tipo: 'nenhum', valor: 0 },
      deslocamento: { ativo: false, valor: 150 },
    },
    overrides,
  )
}

/** Config completa derivada do CONFIG_DEFAULT, com sobrescritas profundas. */
export function makeConfig(overrides: DeepPartial<Config> = {}): Config {
  return mergeProfundo<Config>(CONFIG_DEFAULT, overrides)
}

/** Orçamento completo; sobrescreva apenas o que o teste precisa. */
export function makeOrcamento(overrides: DeepPartial<OrcamentoRodizio> = {}): OrcamentoRodizio {
  return mergeProfundo<OrcamentoRodizio>(
    {
      id: 'orcamento-1',
      criadoEm: '2026-10-03T12:00:00.000Z',
      tipo: 'rodizio',
      cliente: { nome: 'Maria Silva', whatsapp: '(85) 99999-9999' },
      evento: { data: '2026-11-15', cidadeBairro: 'Fortaleza, Aldeota', observacoes: '' },
      convidados: { adultos: 25, criancas0a4: 0, criancas5a9: 0 },
      deslocamento: { ativo: false, valor: 150 },
      pagamento: 'parcelado',
      desconto: { tipo: 'nenhum', valor: 0 },
    },
    overrides,
  )
}

/** Estado completo do editor da Ilha de pizzas. */
export function makeIlhaState(overrides: DeepPartial<IlhaState> = {}): IlhaState {
  return mergeProfundo<IlhaState>(
    {
      criadoEm: '2026-10-03T12:00:00.000Z',
      cliente: { nome: 'Maria Silva', whatsapp: '(85) 99999-9999' },
      evento: { data: '2026-11-15', cidadeBairro: 'Fortaleza, Aldeota', observacoes: '' },
      pagamento: 'parcelado',
      desconto: { tipo: 'nenhum', valor: 0 },
      ilha: structuredClone(ILHA_VAZIA),
    },
    overrides,
  )
}
