import { formatBRLCompact } from '@/utils/money'

export { formatarData as pdfData } from '@/utils/datas'

export type MoneyParts = {
  cifrao: string
  inteiro: string
  centavos: string
}

export function pdfFormatBRL(value: number): MoneyParts {
  const [inteiro = '0', centavos = '00'] = formatBRLCompact(value).split(',')
  return { cifrao: 'R$', inteiro, centavos }
}
