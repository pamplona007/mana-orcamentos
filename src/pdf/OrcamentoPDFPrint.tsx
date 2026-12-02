import { Document } from '@react-pdf/renderer'
import './fonts'
import type { OrcamentoRodizio, TotaisPorPlano } from '@/types/orcamento'
import type { Config } from '@/types/config'
import { PRINT_THEME } from './styles'
import { PageCapa } from './pages/PageCapa'
import { PageCardapio } from './pages/PageCardapio'
import { PageComparativo } from './pages/PageComparativo'
import { PageUnidade } from './pages/PageUnidade'
import { PageCondicoes } from './pages/PageCondicoes'

export type OrcamentoPDFPrintProps = {
  orcamento: OrcamentoRodizio
  totais: TotaisPorPlano
  validadeISO: string
  config: Config
}

export function OrcamentoPDFPrint({ orcamento, totais, validadeISO, config }: OrcamentoPDFPrintProps) {
  return (
    <Document title="Orçamento Maná Pizzas (P&B)" author="Maná Pizzas & Eventos">
      <PageCapa orcamento={orcamento} totais={totais} validadeISO={validadeISO} config={config} theme={PRINT_THEME} />
      <PageCardapio orcamento={orcamento} totais={totais} validadeISO={validadeISO} config={config} theme={PRINT_THEME} />
      <PageComparativo orcamento={orcamento} totais={totais} validadeISO={validadeISO} config={config} theme={PRINT_THEME} />
      <PageUnidade orcamento={orcamento} totais={totais} validadeISO={validadeISO} config={config} theme={PRINT_THEME} />
      <PageCondicoes orcamento={orcamento} totais={totais} validadeISO={validadeISO} config={config} theme={PRINT_THEME} />
    </Document>
  )
}
