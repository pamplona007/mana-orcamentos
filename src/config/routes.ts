import { createElement, lazy, Suspense } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { AreaShell } from '@/components/AreaShell'
import { RequireAuth } from '@/components/RequireAuth'
import { Editor } from '@/pages/Editor'
import { History, HistoryIlha, HistoryRodizio } from '@/pages/History'
import { Ilha } from '@/pages/Ilha'
import { Login } from '@/pages/Login'
import { Settings } from '@/pages/Settings'

const Preview = lazy(() =>
  import('@/pages/Preview').then((m) => ({ default: m.Preview })),
)

const IlhaPreview = lazy(() =>
  import('@/pages/Ilha/Preview').then((m) => ({ default: m.IlhaPreview })),
)

function lazyElement(element: ReturnType<typeof createElement>, texto: string) {
  return createElement(
    Suspense,
    {
      fallback: createElement(
        'div',
        { style: { padding: 'var(--space-7)', color: 'var(--cream-dim)' } },
        texto,
      ),
    },
    element,
  )
}

const previewElement = lazyElement(createElement(Preview), 'Carregando preview…')
const ilhaPreviewElement = lazyElement(createElement(IlhaPreview), 'Carregando preview…')

/**
 * Árvore de rotas. Cada tipo de orçamento tem Editor, Preview e Histórico
 * próprios (`/rodizio*` e `/ilha*`). As URLs legadas (`/`, `/preview`,
 * `/history`) redirecionam para o rodízio, e `/orcamentos/novo` continua
 * abrindo o editor do rodízio — nenhuma URL existente quebra.
 */
export const appRoutes: RouteObject[] = [
  { path: '/login', element: createElement(Login) },
  {
    path: '/',
    element: createElement(RequireAuth, null, createElement(AppShell)),
    children: [
      { index: true, element: createElement(Navigate, { to: '/rodizio', replace: true }) },

      { path: 'rodizio', element: createElement(Editor) },
      { path: 'rodizio/preview', element: previewElement },
      { path: 'rodizio/historico', element: createElement(HistoryRodizio) },

      { path: 'ilha', element: createElement(Ilha) },
      { path: 'ilha/preview', element: ilhaPreviewElement },
      { path: 'ilha/historico', element: createElement(HistoryIlha) },

      // URLs legadas do rodízio.
      { path: 'preview', element: createElement(Navigate, { to: '/rodizio/preview', replace: true }) },
      { path: 'history', element: createElement(Navigate, { to: '/rodizio/historico', replace: true }) },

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
