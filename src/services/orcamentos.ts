import type {
  OrcamentoIlha,
  OrcamentoRodizio,
  TotaisIlha,
  TotaisIlhaItem,
  TotaisPorPlano,
} from '@/types/orcamento'
import { normalizarIlha } from '@/services/ilha'

export type OrcamentoSalvoRodizio = OrcamentoRodizio & {
  totais: TotaisPorPlano
}

export type OrcamentoSalvoIlha = OrcamentoIlha & {
  totais: TotaisIlha
}

export type OrcamentoSalvo = OrcamentoSalvoRodizio | OrcamentoSalvoIlha

const STORAGE_KEY = 'mana-orcamentos:v1'

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function numeroSeguro(valor: unknown): number {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : 0
}

function normalizarLinha(valor: unknown): TotaisIlhaItem | null {
  if (!ehObjeto(valor)) return null
  const linha: TotaisIlhaItem = {
    rotulo: typeof valor.rotulo === 'string' ? valor.rotulo : '',
    quantidade: Math.max(0, numeroSeguro(valor.quantidade)),
    valorUnitario: Math.max(0, numeroSeguro(valor.valorUnitario)),
    total: Math.max(0, numeroSeguro(valor.total)),
  }
  if (typeof valor.detalhe === 'string') linha.detalhe = valor.detalhe
  return linha
}

function normalizarLinhas(valor: unknown): TotaisIlhaItem[] {
  if (!Array.isArray(valor)) return []
  return valor.flatMap((item) => {
    const linha = normalizarLinha(item)
    return linha ? [linha] : []
  })
}

/**
 * Normaliza os totais congelados da Ilha: um documento corrompido ou parcial
 * não pode derrubar o Histórico nem exibir `NaN`. Arrays ausentes viram `[]` e
 * qualquer número inválido vira 0. Os campos de parcelamento que documentos
 * antigos ainda carregam são descartados — o app não modela mais valor
 * parcelado.
 */
export function normalizarTotaisIlha(bruto: unknown): TotaisIlha {
  if (!ehObjeto(bruto)) {
    return {
      itens: [],
      pacotes: [],
      subtotal: 0,
      deslocamento: 0,
      descontoAplicado: 0,
      total: 0,
      totalAvista: 0,
    }
  }
  return {
    itens: normalizarLinhas(bruto.itens),
    pacotes: normalizarLinhas(bruto.pacotes),
    subtotal: numeroSeguro(bruto.subtotal),
    deslocamento: numeroSeguro(bruto.deslocamento),
    descontoAplicado: numeroSeguro(bruto.descontoAplicado),
    total: numeroSeguro(bruto.total),
    totalAvista: numeroSeguro(bruto.totalAvista),
  }
}

/**
 * Valida e normaliza um documento de orçamento vindo do Firestore/localStorage.
 * Documentos antigos (sem `tipo`) são lidos como `'rodizio'`, e o payload da
 * Ilha é completado com zero — nada que já existe deixa de abrir.
 */
export function normalizarOrcamentoSalvo(value: unknown): OrcamentoSalvo | null {
  if (!ehObjeto(value)) return null
  if (typeof value.id !== 'string') return null
  if (typeof value.criadoEm !== 'string') return null
  if (!ehObjeto(value.cliente)) return null
  if (!ehObjeto(value.totais)) return null

  if (value.tipo === 'ilha') {
    const totais = normalizarTotaisIlha(value.totais)
    return {
      ...(value as unknown as OrcamentoSalvoIlha),
      tipo: 'ilha',
      ilha: normalizarIlha(value.ilha, totais.deslocamento),
      totais,
    }
  }

  if (!ehObjeto(value.convidados) || !ehObjeto(value.deslocamento)) return null
  return { ...(value as unknown as OrcamentoSalvoRodizio), tipo: 'rodizio' }
}

export function isOrcamentoSalvo(value: unknown): value is OrcamentoSalvo {
  return normalizarOrcamentoSalvo(value) !== null
}

function readAll(): OrcamentoSalvo[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const normalizado = normalizarOrcamentoSalvo(item)
      return normalizado ? [normalizado] : []
    })
  } catch {
    return []
  }
}

function writeAll(list: OrcamentoSalvo[]): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

export function listarOrcamentos(): OrcamentoSalvo[] {
  return readAll().sort(
    (a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime(),
  )
}

export function obterOrcamento(id: string): OrcamentoSalvo | null {
  return readAll().find((o) => o.id === id) ?? null
}

export function salvarOrcamento(
  orcamento: OrcamentoRodizio,
  totais: TotaisPorPlano,
): OrcamentoSalvo {
  const all = readAll()
  const novo: OrcamentoSalvoRodizio = { ...orcamento, tipo: 'rodizio', totais }
  const idx = all.findIndex((o) => o.id === novo.id)
  if (idx >= 0) {
    all[idx] = novo
  } else {
    all.push(novo)
  }
  writeAll(all)
  return novo
}

export function removerOrcamento(id: string): void {
  const all = readAll()
  const restantes = all.filter((o) => o.id !== id)
  if (restantes.length === all.length) return
  writeAll(restantes)
}

export function duplicarOrcamento(id: string): OrcamentoSalvo | null {
  const original = obterOrcamento(id)
  if (!original) return null
  const copia: OrcamentoSalvo = {
    ...original,
    id: crypto.randomUUID(),
    criadoEm: new Date().toISOString(),
    cliente: { ...original.cliente, nome: `${original.cliente.nome} (cópia)` },
  }
  const all = readAll()
  all.push(copia)
  writeAll(all)
  return copia
}
