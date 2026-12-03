import { createElement } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { AreaShell } from '@/components/AreaShell'
import { RequireAuth } from '@/components/RequireAuth'
import { Editor } from '@/pages/Editor'
import { History, HistoryIlha, HistoryRodizio } from '@/pages/History'
import { Ilha } from '@/pages/Ilha'
import { Login } from '@/pages/Login'
import { Settings } from '@/pages/Settings'

/**
 * Árvore de rotas. Cada tipo de orçamento tem uma única página (Editor), que
 * concentra edição, preview e geração de PDF. `/rodizio/preview` e
 * `/ilha/preview` continuam respondendo: redirecionam para a página do editor
 * com o preview aberto (`?preview=1`), e as URLs legadas (`/`, `/preview`,
 * `/history`) seguem redirecionando para o rodízio — nenhuma URL existente
 * quebra.
 */
export const appRoutes: RouteObject[] = [
  { path: '/login', element: createElement(Login) },
  {
    path: '/',
    element: createElement(RequireAuth, null, createElement(AppShell)),
    children: [
      { index: true, element: createElement(Navigate, { to: '/rodizio', replace: true }) },

      { path: 'rodizio', element: createElement(Editor) },
      {
        path: 'rodizio/preview',
        element: createElement(Navigate, { to: '/rodizio?preview=1', replace: true }),
      },
      { path: 'rodizio/historico', element: createElement(HistoryRodizio) },

      { path: 'ilha', element: createElement(Ilha) },
      {
        path: 'ilha/preview',
        element: createElement(Navigate, { to: '/ilha?preview=1', replace: true }),
      },
      { path: 'ilha/historico', element: createElement(HistoryIlha) },

      // URLs legadas do rodízio.
      {
        path: 'preview',
        element: createElement(Navigate, { to: '/rodizio?preview=1', replace: true }),
      },
      {
        path: 'history',
        element: createElement(Navigate, { to: '/rodizio/historico', replace: true }),
      },

      { path: 'settings', element: createElement(Settings) },
      {
        path: 'orcamentos',
        element: createElement(AreaShell, { areaId: 'orcamentos' }),
        children: [
          { index: true, element: createElement(History) },
          { path: 'novo', element: createElement(Editor) },
        ],
      },
    ],
  },
]
