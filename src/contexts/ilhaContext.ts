import { createContext } from 'react'
import type {
  Cliente,
  Deslocamento,
  Desconto,
  Evento,
  IlhaItemId,
  IlhaPacoteId,
  IlhaState,
  OrcamentoIlha,
  Pagamento,
  TotaisIlha,
} from '@/types/orcamento'

export type IlhaCtx = {
  state: IlhaState
  setCriadoEm: (criadoEm: string) => void
  setCliente: (cliente: Cliente) => void
  setEvento: (evento: Partial<Evento>) => void
  setPagamento: (pagamento: Pagamento) => void
  setDesconto: (desconto: Partial<Desconto>) => void
  setItemQtd: (id: IlhaItemId, quantidade: number) => void
  setPacoteQtd: (id: IlhaPacoteId, quantidade: number) => void
  setDeslocamento: (deslocamento: Partial<Deslocamento>) => void
  reset: () => void
  load: (state: IlhaState) => void
  totais: TotaisIlha
  toOrcamento: (id?: string) => OrcamentoIlha
}

export const IlhaContext = createContext<IlhaCtx | null>(null)
