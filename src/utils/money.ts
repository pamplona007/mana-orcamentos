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

/**
 * Arredonda a centavos pela representação decimal, não pelo ponto flutuante:
 * 264,715 vira 264,72, como o formatBRL exibe. Math.round(x * 100) derruba o
 * meio centavo quando o produto cai em 26471,4999….
 */
export function arredondarCentavos(value: number): number {
  return Math.round(Number((value * 100).toPrecision(15))) / 100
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
