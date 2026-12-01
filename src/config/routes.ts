import { createElement, lazy, Suspense } from 'react'
import type { RouteObject } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { AreaShell } from '@/components/AreaShell'
import { RequireAuth } from '@/components/RequireAuth'
import { Editor } from '@/pages/Editor'
import { History } from '@/pages/History'
import { Login } from '@/pages/Login'
import { Settings } from '@/pages/Settings'

const Preview = lazy(() =>
  import('@/pages/Preview').then((m) => ({ default: m.Preview })),
)

const previewElement = createElement(
  Suspense,
  {
    fallback: createElement(
      'div',
      { style: { padding: 'var(--space-7)', color: 'var(--cream-dim)' } },
      'Carregando preview…',
    ),
  },
  createElement(Preview),
)

/**
 * Árvore de rotas. As URLs legadas (`/`, `/preview`, `/history`, `/settings`)
 * continuam válidas; as áreas aninhadas ganham um layout próprio (`AreaShell`)
 * com subnavegação, sem reestruturar as rotas existentes.
 */
export const appRoutes: RouteObject[] = [
  { path: '/login', element: createElement(Login) },
  {
    path: '/',
    element: createElement(RequireAuth, null, createElement(AppShell)),
    children: [
      { index: true, element: createElement(Editor) },
      { path: 'preview', element: previewElement },
      { path: 'history', element: createElement(History) },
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
