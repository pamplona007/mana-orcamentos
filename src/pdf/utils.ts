import { SABORES_DOCES, SABORES_PLACEHOLDER, SABORES_SALGADOS } from '@/services/cardapio'
import { PIZZAS_POR_CONVIDADO, SINAL_RESERVA } from '@/services/precos'
import type { Config } from '@/types/config'
import type { Convidado, PlanoId, Totais, TotaisPorPlano } from '@/types/orcamento'
import { calcularConvidados } from '@/utils/convidados'
import { applyDescontoAvista } from '@/utils/money'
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
  precoPizzaCartao: number
  precoPizzaPix: number
}

/**
 * Dados exibidos pelo PDF do plano 4. Pizzas e equivalentes saem do mesmo
 * cálculo que gera o total cobrado; o preço Pix vem da tabela configurada com
 * o desconto global, nunca de um valor estático.
 */
export function resumoUnidade(
  convidados: Convidado,
  total: Totais,
  descontoAvista: number,
): ResumoUnidade {
  const precoPizzaCartao = total.precoPessoaUsado
  return {
    convidadosBrutos:
      Math.max(0, convidados.adultos) +
      Math.max(0, convidados.criancas0a4) +
      Math.max(0, convidados.criancas5a9),
    adultosEquivalentes: calcularConvidados(convidados),
    pizzas: total.pizzas,
    precoPizzaCartao,
    precoPizzaPix: applyDescontoAvista(precoPizzaCartao, descontoAvista),
  }
}

/** Condições de reserva: sinal de 30% e desconto à vista são coisas distintas. */
export function textoCondicaoReserva(config: Config): string {
  const pctSinal = Math.round(SINAL_RESERVA * 100)
  const pctDesconto = Math.round(config.pdf.adicionais.descontoAvista * 100)
  return `Sinal de ${pctSinal}% do valor no Pix para reservar a data. À vista no Pix com ${pctDesconto}% de desconto.`
}

/**
 * Rodapé de cálculo do plano 4. Mostra o preço de tabela e o desconto aplicado
 * sobre o total agregado — não o produto "pizzas × preço Pix por unidade", que
 * não fecha por causa do arredondamento por unidade.
 */
export function textoCalculoUnidade(resumo: ResumoUnidade, config: Config): string {
  const pctDesconto = Math.round(config.pdf.adicionais.descontoAvista * 100)
  return `Calculado com ${resumo.pizzas} pizzas ao preço de tabela de ${formatBRL(
    resumo.precoPizzaCartao,
  )} por pizza. No Pix, ${pctDesconto}% de desconto sobre o total. Adicionais opcionais não estão incluídos neste total.`
}
