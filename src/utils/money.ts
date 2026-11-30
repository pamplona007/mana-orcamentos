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

export function parseBRL(input: string): number {
  const cleaned = input.replace(/[^\d,.-]/g, '')
  const pontoDecimal = !cleaned.includes(',') && /^-?\d+\.\d{1,2}$/.test(cleaned)
  const normalizado = pontoDecimal
    ? cleaned
    : cleaned.replace(/\./g, '').replace(',', '.')
  const parsed = Number.parseFloat(normalizado)
  return Number.isFinite(parsed) ? parsed : 0
}

export function roundParcela(total: number, parcelas: number): number {
  return Math.round((total / parcelas) * 100) / 100
}

export function applyDescontoAvista(total: number, desconto: number): number {
  return Math.round(total * (1 - desconto) * 100) / 100
}
