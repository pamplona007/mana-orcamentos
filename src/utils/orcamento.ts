import type { LoadableState } from '@/types/orcamento'

/**
 * Assinatura dos campos que compõem o orçamento. Serve para saber se o
 * snapshot salvo ainda representa o que está no editor.
 */
export function assinaturaOrcamento(orcamento: LoadableState): string {
  return JSON.stringify({
    criadoEm: orcamento.criadoEm,
    cliente: orcamento.cliente,
    evento: orcamento.evento,
    convidados: orcamento.convidados,
    pagamento: orcamento.pagamento,
    desconto: orcamento.desconto,
    deslocamento: orcamento.deslocamento,
  })
}

export type StatusOrcamento = {
  label: 'Válido' | 'Expirado'
  tone: 'ok' | 'expired'
}

export function statusDoOrcamento(validadeISO: string): StatusOrcamento {
  if (new Date(validadeISO) < new Date()) {
    return { label: 'Expirado', tone: 'expired' }
  }
  return { label: 'Válido', tone: 'ok' }
}
