import { Document } from '@react-pdf/renderer'
import './fonts'
import type { OrcamentoIlha, TotaisIlha } from '@/types/orcamento'
import type { Config } from '@/types/config'
import { PageIlhaCapa } from './pages/PageIlhaCapa'
import { PageIlhaItens } from './pages/PageIlhaItens'
import { PageIlhaCatalogo } from './pages/PageIlhaCatalogo'
import { PageIlhaPacotes } from './pages/PageIlhaPacotes'
import { PageCondicoes } from './pages/PageCondicoes'

export type OrcamentoIlhaPDFProps = {
  orcamento: OrcamentoIlha
  totais: TotaisIlha
  validadeISO: string
  config: Config
}

export function OrcamentoIlhaPDF({
  orcamento,
  totais,
  validadeISO,
  config,
}: OrcamentoIlhaPDFProps) {
  return (
    <Document title="Orçamento Maná — Ilha de pizzas" author="Maná Pizzas & Eventos">
      <PageIlhaCapa
        orcamento={orcamento}
        totais={totais}
        validadeISO={validadeISO}
        config={config}
      />
      <PageIlhaItens totais={totais} validadeISO={validadeISO} config={config} />
      <PageIlhaCatalogo config={config} />
      <PageIlhaPacotes
        orcamento={orcamento}
        totais={totais}
        validadeISO={validadeISO}
        config={config}
      />
      <PageCondicoes
        orcamento={orcamento}
        totais={totais}
        validadeISO={validadeISO}
        config={config}
      />
    </Document>
  )
}
