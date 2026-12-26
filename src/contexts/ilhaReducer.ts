import type { Config } from '@/types/config'
import type {
  Cliente,
  Deslocamento,
  Desconto,
  Evento,
  IlhaItemId,
  IlhaPacoteId,
  IlhaState,
  Pagamento,
} from '@/types/orcamento'
import { ILHA_VAZIA } from '@/services/ilha'

export type IlhaAction =
  | { type: 'setCriadoEm'; criadoEm: string }
  | { type: 'setCliente'; cliente: Cliente }
  | { type: 'setEvento'; evento: Partial<Evento> }
  | { type: 'setPagamento'; pagamento: Pagamento }
  | { type: 'setDesconto'; desconto: Partial<Desconto> }
  | { type: 'setItemQtd'; id: IlhaItemId; quantidade: number }
  | { type: 'setPacoteQtd'; id: IlhaPacoteId; quantidade: number }
  | { type: 'setDeslocamento'; deslocamento: Partial<Deslocamento> }
  | { type: 'reset'; config: Config }
  | { type: 'load'; state: IlhaState }

export function buildInitialIlhaState(config: Config): IlhaState {
  return {
    criadoEm: new Date().toISOString(),
    cliente: { nome: '', whatsapp: '' },
    evento: { data: '', cidadeBairro: '', observacoes: '' },
    pagamento: config.editor.pagamentoPadrao,
    desconto: { tipo: 'nenhum', valor: 0 },
    ilha: {
      itens: { ...ILHA_VAZIA.itens },
      pacotes: { ...ILHA_VAZIA.pacotes },
      deslocamento: {
        ...ILHA_VAZIA.deslocamento,
        valor: config.pdf.ilha.deslocamentoPadrao.valor,
      },
    },
  }
}

function limitarQuantidade(valor: number): number {
  if (!Number.isFinite(valor)) return 0
  return Math.max(0, Math.trunc(valor))
}

export function ilhaReducer(state: IlhaState, action: IlhaAction): IlhaState {
  switch (action.type) {
    case 'setCriadoEm':
      return { ...state, criadoEm: action.criadoEm }
    case 'setCliente':
      return { ...state, cliente: action.cliente }
    case 'setEvento':
      return { ...state, evento: { ...state.evento, ...action.evento } }
    case 'setPagamento':
      return { ...state, pagamento: action.pagamento }
    case 'setDesconto':
      return { ...state, desconto: { ...state.desconto, ...action.desconto } }
    case 'setItemQtd':
      return {
        ...state,
        ilha: {
          ...state.ilha,
          itens: { ...state.ilha.itens, [action.id]: limitarQuantidade(action.quantidade) },
        },
      }
    case 'setPacoteQtd':
      return {
        ...state,
        ilha: {
          ...state.ilha,
          pacotes: {
            ...state.ilha.pacotes,
            [action.id]: limitarQuantidade(action.quantidade),
          },
        },
      }
    case 'setDeslocamento':
      return {
        ...state,
        ilha: {
          ...state.ilha,
          deslocamento: { ...state.ilha.deslocamento, ...action.deslocamento },
        },
      }
    case 'reset':
      return buildInitialIlhaState(action.config)
    case 'load':
      return action.state
  }
}
