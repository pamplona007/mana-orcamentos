import type { Pagamento } from '@/types/orcamento'

/**
 * Fonte única da frase de condição de pagamento usada no WhatsApp. Deriva o
 * percentual e o número de parcelas da config para Preview, Histórico e a
 * prévia das Configurações não divergirem.
 */
export function condicaoPagamento(
  pagamento: Pagamento,
  descontoAvista: number,
  parcelas: number,
): string {
  if (pagamento === 'pix') {
    return `à vista no Pix com ${Math.round(descontoAvista * 100)}% de desconto`
  }
  return `parcelado em ${parcelas}x no cartão`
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
