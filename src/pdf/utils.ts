import { SABORES_DOCES, SABORES_PLACEHOLDER, SABORES_SALGADOS } from '@/services/cardapio'
import { PIZZAS_POR_CONVIDADO, SINAL_RESERVA } from '@/services/precos'
import type { Config } from '@/types/config'
import type { Convidado, PlanoId, Totais, TotaisPorPlano } from '@/types/orcamento'
import { calcularConvidados } from '@/utils/convidados'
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

/** Relação "1 pizza a cada X pessoas", derivada do fator real de pizzas. */
export function pessoasPorPizzaTexto(): string {
  return (1 / PIZZAS_POR_CONVIDADO).toFixed(2).replace('.', ',')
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

export type ResumoUnidade = {
  convidadosBrutos: number
  adultosEquivalentes: number
  pizzas: number
  precoPizzaAvista: number
}

/**
 * Dados exibidos pelo PDF do plano 4. Pizzas e equivalentes saem do mesmo
 * cálculo que gera o total cobrado; o preço por pizza vem da tabela
 * configurada — o preço de tabela já é o preço à vista.
 */
export function resumoUnidade(convidados: Convidado, total: Totais): ResumoUnidade {
  return {
    convidadosBrutos:
      Math.max(0, convidados.adultos) +
      Math.max(0, convidados.criancas0a4) +
      Math.max(0, convidados.criancas5a9),
    adultosEquivalentes: calcularConvidados(convidados),
    pizzas: total.pizzas,
    precoPizzaAvista: total.precoPessoaUsado,
  }
}

/** Condições de reserva: sinal de 30% e "à vista no Pix" são coisas distintas. */
export function textoCondicaoReserva(_config: Config): string {
  const pctSinal = Math.round(SINAL_RESERVA * 100)
  return `Sinal de ${pctSinal}% do valor no Pix para reservar a data. À vista no Pix.`
}

/**
 * Rodapé de cálculo do plano 4. Fecha com o total impresso no callout em
 * qualquer combinação: pizzas × preço à vista + deslocamento − desconto
 * negociado. Sem os ajustes explícitos, um total com deslocamento ou desconto
 * lia como um erro de conta.
 */
export function textoCalculoUnidade(resumo: ResumoUnidade, total: Totais): string {
  const ajustes: string[] = []
  if (total.deslocamento > 0) {
    ajustes.push(`mais ${formatBRL(total.deslocamento)} de deslocamento`)
  }
  if (total.descontoAplicado > 0) {
    ajustes.push(`menos ${formatBRL(total.descontoAplicado)} de desconto negociado`)
  }
  const complemento = ajustes.length > 0 ? `, ${ajustes.join(' e ')}` : ''
  return `Calculado com ${resumo.pizzas} pizzas ao preço à vista de ${formatBRL(
    resumo.precoPizzaAvista,
  )} por pizza${complemento}. Adicionais opcionais não estão incluídos neste total.`
}
