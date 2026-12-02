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
import type { IlhaState, OrcamentoIlha, TotaisIlha } from '@/types/orcamento'
import { calcularTotaisIlha } from '@/utils/calculoIlha'
import { AuthContext } from './authContext'
import { ConfigContext } from './configContext'
import { buildInitialIlhaState, ilhaReducer } from './ilhaReducer'
import { IlhaContext, type IlhaCtx } from './ilhaContext'

function useConfigOrDefault(): Config {
  const ctx = useContext(ConfigContext)
  return ctx?.config ?? CONFIG_DEFAULT
}

export function IlhaProvider({ children }: { children: ReactNode }) {
  const config = useConfigOrDefault()
  const auth = useContext(AuthContext)
  const [state, dispatch] = useReducer(ilhaReducer, null, () => buildInitialIlhaState(config))

  // Mesmo comportamento do rascunho do rodízio: um logout fora do botão Sair
  // também zera o rascunho da Ilha.
  const usuarioAnterior = useRef(auth?.user ?? null)
  useEffect(() => {
    const anterior = usuarioAnterior.current
    const atual = auth?.user ?? null
    usuarioAnterior.current = atual
    if (anterior !== null && atual === null) {
      dispatch({ type: 'reset', config })
    }
  }, [auth?.user, config])

  const totais = useMemo<TotaisIlha>(
    () =>
      calcularTotaisIlha(state.ilha, state.desconto, {
        precos: config.pdf.ilha,
        descontoAvista: config.pdf.adicionais.descontoAvista,
        parcelas: config.pdf.adicionais.parcelas,
      }),
    [state.ilha, state.desconto, config.pdf.ilha, config.pdf.adicionais],
  )

  const toOrcamento = useCallback(
    (id?: string): OrcamentoIlha => ({
      id: id ?? crypto.randomUUID(),
      criadoEm: state.criadoEm,
      tipo: 'ilha',
      cliente: state.cliente,
      evento: state.evento,
      pagamento: state.pagamento,
      desconto: state.desconto,
      ilha: state.ilha,
    }),
    [state],
  )

  const value: IlhaCtx = {
    state,
    setCriadoEm: (criadoEm) => dispatch({ type: 'setCriadoEm', criadoEm }),
    setCliente: (cliente) => dispatch({ type: 'setCliente', cliente }),
    setEvento: (evento) => dispatch({ type: 'setEvento', evento }),
    setPagamento: (pagamento) => dispatch({ type: 'setPagamento', pagamento }),
    setDesconto: (desconto) => dispatch({ type: 'setDesconto', desconto }),
    setItemQtd: (id, quantidade) => dispatch({ type: 'setItemQtd', id, quantidade }),
    setPacoteQtd: (id, quantidade) => dispatch({ type: 'setPacoteQtd', id, quantidade }),
    setRegiao: (regiao) => dispatch({ type: 'setRegiao', regiao }),
    reset: () => dispatch({ type: 'reset', config }),
    load: (s: IlhaState) => dispatch({ type: 'load', state: s }),
    totais,
    toOrcamento,
  }

  return <IlhaContext.Provider value={value}>{children}</IlhaContext.Provider>
}
