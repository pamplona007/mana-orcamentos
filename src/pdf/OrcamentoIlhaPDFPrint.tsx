import { Document } from '@react-pdf/renderer'
import './fonts'
import type { OrcamentoIlha, TotaisIlha } from '@/types/orcamento'
import type { Config } from '@/types/config'
import { PRINT_THEME } from './styles'
import { PageIlhaCapa } from './pages/PageIlhaCapa'
import { PageIlhaItens } from './pages/PageIlhaItens'
import { PageIlhaCatalogo } from './pages/PageIlhaCatalogo'
import { PageIlhaPacotes } from './pages/PageIlhaPacotes'
import { PageCondicoes } from './pages/PageCondicoes'

export type OrcamentoIlhaPDFPrintProps = {
  orcamento: OrcamentoIlha
  totais: TotaisIlha
  validadeISO: string
  config: Config
}

export function OrcamentoIlhaPDFPrint({
  orcamento,
  totais,
  validadeISO,
  config,
}: OrcamentoIlhaPDFPrintProps) {
  return (
    <Document title="Orçamento Maná — Ilha de pizzas (P&B)" author="Maná Pizzas & Eventos">
      <PageIlhaCapa
        orcamento={orcamento}
        totais={totais}
        validadeISO={validadeISO}
        config={config}
        theme={PRINT_THEME}
      />
      <PageIlhaItens
        totais={totais}
        validadeISO={validadeISO}
        config={config}
        theme={PRINT_THEME}
      />
      <PageIlhaCatalogo config={config} theme={PRINT_THEME} />
      <PageIlhaPacotes
        orcamento={orcamento}
        totais={totais}
        validadeISO={validadeISO}
        config={config}
        theme={PRINT_THEME}
      />
      <PageCondicoes
        orcamento={orcamento}
        totais={totais}
        validadeISO={validadeISO}
        config={config}
        theme={PRINT_THEME}
      />
    </Document>
  )
}
