import { orcamentoParaDownloadSchema, ROTULOS_CAMPOS_DOWNLOAD } from '@/schemas/editorSchema'
import type { IlhaState, LoadableState, State } from '@/types/orcamento'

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

/** Mesma ideia da assinatura do rodízio, para o payload da Ilha. */
export function assinaturaIlha(orcamento: IlhaState): string {
  return JSON.stringify({
    criadoEm: orcamento.criadoEm,
    cliente: orcamento.cliente,
    evento: orcamento.evento,
    pagamento: orcamento.pagamento,
    desconto: orcamento.desconto,
    ilha: orcamento.ilha,
  })
}

export type StatusOrcamento = {
  label: 'Válido' | 'Expirado'
  tone: 'ok' | 'expired'
}

export type DisponibilidadeDownload =
  | { completo: true; faltando: string[]; mensagem: null }
  | { completo: false; faltando: string[]; mensagem: string }

export type OrcamentoParaDownload = {
  cliente: Pick<State['cliente'], 'nome'>
  evento: Pick<State['evento'], 'data' | 'cidadeBairro'>
}

function listarEmPortugues(itens: string[]): string {
  if (itens.length <= 1) return itens[0] ?? ''
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`
}

/**
 * Diz se o orçamento tem os campos obrigatórios para baixar o PDF (PAMP-282
 * #15). É puro e consome `orcamentoParaDownloadSchema` — a fonte da verdade.
 * Não confundir com a validade do formulário: o Editor aceita campos vazios.
 */
export function verificarDownload(
  orcamento: OrcamentoParaDownload,
): DisponibilidadeDownload {
  const resultado = orcamentoParaDownloadSchema.safeParse(orcamento)
  if (resultado.success) {
    return { completo: true, faltando: [], mensagem: null }
  }

  const faltando = resultado.error.issues.flatMap((issue) => {
    const caminho = issue.path.join('.') as keyof typeof ROTULOS_CAMPOS_DOWNLOAD
    const rotulo = ROTULOS_CAMPOS_DOWNLOAD[caminho]
    return rotulo ? [rotulo] : []
  })

  return {
    completo: false,
    faltando,
    mensagem: `Preencha ${listarEmPortugues(faltando)} para gerar o PDF.`,
  }
}

export function statusDoOrcamento(validadeISO: string): StatusOrcamento {
  if (new Date(validadeISO) < new Date()) {
    return { label: 'Expirado', tone: 'expired' }
  }
  return { label: 'Válido', tone: 'ok' }
}
