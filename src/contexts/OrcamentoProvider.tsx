import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react'
import type { Config } from '@/types/config'
import { CONFIG_DEFAULT } from '@/types/config'
import type { OrcamentoRodizio, TotaisPorPlano } from '@/types/orcamento'
import { calcularTotais } from '@/utils/calculo'
import { AuthContext } from './authContext'
import { ConfigContext } from './configContext'
import { buildInitialState, reducer } from './orcamentoReducer'
import { OrcamentoContext, type OrcamentoCtx } from './orcamentoContext'

function useConfigOrDefault(): Config {
  const ctx = useContext(ConfigContext)
  return ctx?.config ?? CONFIG_DEFAULT
}

export function OrcamentoProvider({ children }: { children: ReactNode }) {
  const config = useConfigOrDefault()
  const auth = useContext(AuthContext)
  const [state, dispatch] = useReducer(reducer, null, () => buildInitialState(config))

  // O rascunho não pode sobreviver a um logout que não passou pelo botão Sair
  // (sessão revogada, troca de senha ou logout em outra aba). Observa a
  // transição usuário → nulo e volta ao estado inicial do atendente.
  const usuarioAnterior = useRef(auth?.user ?? null)
  useEffect(() => {
    const anterior = usuarioAnterior.current
    const atual = auth?.user ?? null
    usuarioAnterior.current = atual
    if (anterior !== null && atual === null) {
      dispatch({ type: 'reset', config })
    }
  }, [auth?.user, config])

  const totais = useMemo<TotaisPorPlano>(() => {
    const opts = { precos: config.pdf.precos, adicionais: config.pdf.adicionais }
    return {
      premium: calcularTotais('premium', state, opts),
      livreBebida: calcularTotais('livre-bebida', state, opts),
      livreSemBebida: calcularTotais('livre-sem-bebida', state, opts),
      unidade: calcularTotais('unidade', state, opts),
    }
  }, [state, config.pdf.precos, config.pdf.adicionais])

  // Identidade estável enquanto o estado não muda: evita recriar o objeto (e o
  // documento do PDF) a cada render do provider.
  const toOrcamento = useCallback(
    (id?: string): OrcamentoRodizio => ({
      tipo: 'rodizio',
      id: id ?? crypto.randomUUID(),
      criadoEm: state.criadoEm,
      cliente: state.cliente,
      evento: state.evento,
      convidados: state.convidados,
      deslocamento: state.deslocamento,
      pagamento: state.pagamento,
      desconto: state.desconto,
    }),
    [state],
  )

  const value: OrcamentoCtx = {
    state,
    setCriadoEm: (criadoEm) => dispatch({ type: 'setCriadoEm', criadoEm }),
    setCliente: (cliente) => dispatch({ type: 'setCliente', cliente }),
    setEvento: (evento) => dispatch({ type: 'setEvento', evento }),
    setConvidados: (convidados) => dispatch({ type: 'setConvidados', convidados }),
    setPagamento: (pagamento) => dispatch({ type: 'setPagamento', pagamento }),
    setDesconto: (desconto) => dispatch({ type: 'setDesconto', desconto }),
    setDeslocamento: (deslocamento) => dispatch({ type: 'setDeslocamento', deslocamento }),
    reset: () => dispatch({ type: 'reset', config }),
    load: (s) => dispatch({ type: 'load', state: s }),
    totais,
    toOrcamento,
  }

  return <OrcamentoContext.Provider value={value}>{children}</OrcamentoContext.Provider>
}
