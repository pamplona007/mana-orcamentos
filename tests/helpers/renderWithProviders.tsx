/**
 * Renderiza a árvore com os dois providers do app e o MemoryRouter.
 *
 * `config` grava a config no `localStorage` antes de montar, para o
 * `ConfigProvider` inicializar já com ela. `route` define a rota inicial.
 */
import type { ReactElement } from 'react'
import { render, type RenderResult } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ConfigProvider } from '@/contexts/ConfigProvider'
import { OrcamentoProvider } from '@/contexts/OrcamentoProvider'
import { salvarConfig } from '@/services/config'
import type { Config } from '@/types/config'
import { makeConfig, type DeepPartial } from './factories'

type OpcoesRender = {
  route?: string
  config?: DeepPartial<Config>
}

export function renderWithProviders(
  ui: ReactElement,
  { route = '/', config }: OpcoesRender = {},
): RenderResult {
  if (config) salvarConfig(makeConfig(config))

  return render(
    <MemoryRouter initialEntries={[route]}>
      <ConfigProvider>
        <OrcamentoProvider>{ui}</OrcamentoProvider>
      </ConfigProvider>
    </MemoryRouter>,
  )
}
