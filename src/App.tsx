import { lazy, Suspense } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { RequireAuth } from '@/components/RequireAuth'
import { Editor } from '@/pages/Editor'
import { History } from '@/pages/History'
import { Login } from '@/pages/Login'
import { Settings } from '@/pages/Settings'
import { AuthProvider } from '@/contexts/AuthProvider'
import { OrcamentoProvider } from '@/contexts/OrcamentoProvider'
import { ConfigProvider } from '@/contexts/ConfigProvider'

const Preview = lazy(() =>
  import('@/pages/Preview').then((m) => ({ default: m.Preview })),
)

const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Editor /> },
      {
        path: 'preview',
        element: (
          <Suspense fallback={<div style={{ padding: 'var(--space-7)', color: 'var(--cream-dim)' }}>Carregando preview…</div>}>
            <Preview />
          </Suspense>
        ),
      },
      { path: 'history', element: <History /> },
      { path: 'settings', element: <Settings /> },
    ],
  },
])

export function App() {
  return (
    <ConfigProvider>
      <AuthProvider>
        <OrcamentoProvider>
          <RouterProvider router={router} />
        </OrcamentoProvider>
      </AuthProvider>
    </ConfigProvider>
  )
}
