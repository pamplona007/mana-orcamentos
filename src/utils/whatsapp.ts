import type { Pagamento } from '@/types/orcamento'
import { formatBRL } from './money'

/**
 * Fonte única da frase de condição de pagamento usada no WhatsApp. Deriva o
 * número de parcelas da config para Preview, Histórico e a prévia das
 * Configurações não divergirem. A condição não exibe valor parcelado.
 */
export function condicaoPagamento(pagamento: Pagamento, parcelas: number): string {
  if (pagamento === 'pix') {
    return 'à vista no Pix'
  }
  return `parcelado em ${parcelas}x no cartão`
}

/**
 * Condição de pagamento seguida do total à vista, usada no WhatsApp da Ilha e
 * no reenvio pelo Histórico. O rótulo diz que o valor é à vista, para o
 * cliente não ler o total como o parcelado, que o atendente informa à parte.
 */
export function condicaoComTotalAvista(condicao: string, totalAvista: number): string {
  return `${condicao} · total à vista a partir de ${formatBRL(totalAvista)}`
}

export type DadosMensagemWhatsApp = {
  template: string
  nome?: string
  empresa?: string
  data?: string
  cidade?: string
  condicao?: string
  validadeHoras?: number | string
}

export function mensagemWhatsApp({
  template,
  nome = '',
  empresa = '',
  data = '',
  cidade = '',
  condicao = '',
  validadeHoras = '',
}: DadosMensagemWhatsApp): string {
  return template
    .replace(/\{nome\}/g, () => (nome ? `, ${nome}` : ''))
    .replace(/\{empresa\}/g, () => empresa)
    .replace(/\{deData\}/g, () => (data ? ` de ${data}` : ''))
    .replace(/\{emCidade\}/g, () => (cidade ? ` (${cidade})` : ''))
    .replace(/\{condicao\}/g, () => condicao)
    .replace(/\{validadeHoras\}/g, () => String(validadeHoras))
}

export function linkWhatsApp(texto: string, telefone: string): string {
  const phone = telefone.replace(/\D/g, '')
  const params = new URLSearchParams({ text: texto })
  if (phone) params.set('phone', `55${phone}`)
  return `https://wa.me/?${params.toString()}`
}
