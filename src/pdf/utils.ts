import { SABORES_DOCES, SABORES_PLACEHOLDER, SABORES_SALGADOS } from '@/services/cardapio'
import { SINAL_RESERVA } from '@/services/precos'
import type { Config } from '@/types/config'
import type { PlanoId, Totais, TotaisPorPlano } from '@/types/orcamento'
import { formatBRL, formatBRLCompact } from '@/utils/money'

export { formatarData as pdfData } from '@/utils/datas'

export const PLANO_TOTAL_KEY: Record<PlanoId, keyof TotaisPorPlano> = {
  premium: 'premium',
  'livre-bebida': 'livreBebida',
  'livre-sem-bebida': 'livreSemBebida',
  unidade: 'unidade',
}

/** Quantidade de sabores exibida pelo app, respeitando o cardápio configurado. */
export function contarSabores(config: Config): number {
  const salgados = config.pdf.cardapio.salgadosCustomizados.filter(Boolean)
  const doces = config.pdf.cardapio.docesCustomizados.filter(Boolean)
  return (salgados.length || SABORES_SALGADOS.length) + (doces.length || SABORES_DOCES.length)
}

/** Troca o marcador de sabores pela contagem real do cardápio configurado. */
export function renderizarSabores(texto: string, config: Config): string {
  return texto.replaceAll(SABORES_PLACEHOLDER, String(contarSabores(config)))
}

/** Linha de desconto negociado para o PDF (ou null quando não há desconto). */
export function linhaDesconto(totais: Totais): string | null {
  if (totais.descontoAplicado <= 0) return null
  return `Desconto negociado: −${formatBRL(totais.descontoAplicado)}`
}

/** Bônus de deslocamento derivado do limite configurado. */
export function textoBonusDeslocamento(config: Config): string {
  return `Deslocamento incluso até ${config.pdf.adicionais.limiteKmDeslocamento} km do centro de Fortaleza.`
}

export type MoneyParts = {
  cifrao: string
  inteiro: string
  centavos: string
}

export function pdfFormatBRL(value: number): MoneyParts {
  const [inteiro = '0', centavos = '00'] = formatBRLCompact(value).split(',')
  return { cifrao: 'R$', inteiro, centavos }
}

/** Condições de reserva: sinal de 30% e "à vista no Pix" são coisas distintas. */
export function textoCondicaoReserva(_config: Config): string {
  const pctSinal = Math.round(SINAL_RESERVA * 100)
  return `Sinal de ${pctSinal}% do valor no Pix para reservar a data. À vista no Pix.`
}

