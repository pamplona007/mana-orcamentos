/**
 * Renderiza a árvore com os providers do app e o MemoryRouter.
 *
 * `config` grava a config no `localStorage` antes de montar, para o
 * `ConfigProvider` inicializar já com ela. `route` define a rota inicial.
 * `user` alimenta o `AuthContext` diretamente (sem Firebase) — o padrão é um
 * atendente autenticado, necessário para os hooks do React Query consultarem
 * os orçamentos.
 */
import type { ReactElement } from 'react'
import { render, type RenderResult } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthContext, type AuthCtx } from '@/contexts/authContext'
import { ConfigProvider } from '@/contexts/ConfigProvider'
import { OrcamentoProvider } from '@/contexts/OrcamentoProvider'
import { IlhaProvider } from '@/contexts/IlhaProvider'
import { salvarConfig } from '@/services/config'
import type { AuthUser } from '@/types/auth'
import type { Config } from '@/types/config'
import { makeConfig, type DeepPartial } from './factories'

type OpcoesRender = {
  route?: string
  config?: DeepPartial<Config>
  user?: AuthUser | null
}

const USUARIO_PADRAO: AuthUser = { uid: 'test-uid', email: 'atendente@mana.test' }

function criarAuth(user: AuthUser | null): AuthCtx {
  return {
    user,
    loading: false,
    signIn: async () => {},
    signUp: async () => {},
    signOut: async () => {},
  }
}

function criarQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })
}

export function renderWithProviders(
  ui: ReactElement,
  { route = '/', config, user = USUARIO_PADRAO }: OpcoesRender = {},
): RenderResult {
  if (config) salvarConfig(makeConfig(config))

  return render(
    <AuthContext.Provider value={criarAuth(user)}>
      <QueryClientProvider client={criarQueryClient()}>
        <MemoryRouter initialEntries={[route]}>
          <ConfigProvider>
            <OrcamentoProvider>
              <IlhaProvider>{ui}</IlhaProvider>
            </OrcamentoProvider>
          </ConfigProvider>
        </MemoryRouter>
      </QueryClientProvider>
    </AuthContext.Provider>,
  )
}
