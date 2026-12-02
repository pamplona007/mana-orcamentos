import { createContext } from 'react'
import type {
  Cliente,
  Convidado,
  Desconto,
  Deslocamento,
  Evento,
  LoadableState,
  OrcamentoRodizio,
  Pagamento,
  State,
  TotaisPorPlano,
} from '@/types/orcamento'

export type OrcamentoCtx = {
  state: State
  setCriadoEm: (criadoEm: string) => void
  setCliente: (cliente: Cliente) => void
  setEvento: (evento: Partial<Evento>) => void
  setConvidados: (convidados: Convidado) => void
  setPagamento: (pagamento: Pagamento) => void
  setDesconto: (desconto: Partial<Desconto>) => void
  setDeslocamento: (deslocamento: Partial<Deslocamento>) => void
  reset: () => void
  load: (state: LoadableState) => void
  totais: TotaisPorPlano
  toOrcamento: (id?: string) => OrcamentoRodizio
}

export const OrcamentoContext = createContext<OrcamentoCtx | null>(null)
