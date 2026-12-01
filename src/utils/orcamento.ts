import type { LoadableState } from '@/types/orcamento'

/**
 * Assinatura dos campos que compõem o orçamento. Serve para saber se o
 * snapshot salvo ainda representa o que está no editor.
 */
export function assinaturaOrcamento(orcamento: LoadableState): string {
  return JSON.stringify({
    cliente: orcamento.cliente,
    evento: orcamento.evento,
    convidados: orcamento.convidados,
    pagamento: orcamento.pagamento,
    desconto: orcamento.desconto,
    deslocamento: orcamento.deslocamento,
  })
}

export type StatusOrcamento = {
  label: 'Rascunho' | 'Válido' | 'Expirado'
  tone: 'fresh' | 'ok' | 'expired'
}

export function statusDoOrcamento(
  orcamento: { criadoEm: string },
  validadeISO: string,
): StatusOrcamento {
  if (orcamento.criadoEm > new Date(Date.now() - 5 * 60 * 1000).toISOString()) {
    return { label: 'Rascunho', tone: 'fresh' }
  }
  if (new Date(validadeISO) < new Date()) {
    return { label: 'Expirado', tone: 'expired' }
  }
  return { label: 'Válido', tone: 'ok' }
}
