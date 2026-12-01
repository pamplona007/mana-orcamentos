// Fonte canônica de formatação de moeda do app. src/pdf/utils.ts consome
// formatBRLCompact daqui para montar a tipografia de preço do PDF.
export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatBRLCompact(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatCentavos(value: number): string {
  const totalCentavos = Math.round(value * 100)
  const sinal = totalCentavos < 0 ? '-' : ''
  const absoluto = Math.abs(totalCentavos)
  const inteiro = Math.floor(absoluto / 100)
  const centavos = absoluto % 100
  return `${sinal}${inteiro},${centavos.toString().padStart(2, '0')}`
}

/**
 * Converte texto em reais para número. Devolve `null` quando a entrada não é
 * um valor reconhecível, para o chamador tratar o erro em vez de exibir
 * silenciosamente "R$ 0,00".
 */
export function parseBRL(input: string): number | null {
  const cleaned = input.replace(/[^\d,.-]/g, '')
  if (!cleaned) return null
  const pontoDecimal = !cleaned.includes(',') && /^-?\d+\.\d{1,2}$/.test(cleaned)
  const normalizado = pontoDecimal
    ? cleaned
    : cleaned.replace(/\./g, '').replace(',', '.')
  if (!/^-?\d+(\.\d+)?$/.test(normalizado)) return null
  const parsed = Number.parseFloat(normalizado)
  return Number.isFinite(parsed) ? parsed : null
}

export function roundParcela(total: number, parcelas: number): number {
  return Math.round((total / parcelas) * 100) / 100
}

export type Parcelamento = {
  parcela: number
  ultimaParcela: number
}

/**
 * Divide `total` em `parcelas` sem perder centavos: as primeiras parcelas usam
 * o valor arredondado e a última absorve a diferença, de modo que
 * `parcela * (parcelas - 1) + ultimaParcela === total`.
 */
export function distribuirParcelas(total: number, parcelas: number): Parcelamento {
  const quantidade = Math.max(1, Math.trunc(parcelas))
  const parcela = roundParcela(total, quantidade)
  const ultimaParcela = Math.round((total - parcela * (quantidade - 1)) * 100) / 100
  return { parcela, ultimaParcela }
}

export function applyDescontoAvista(total: number, desconto: number): number {
  return Math.round(total * (1 - desconto) * 100) / 100
}
