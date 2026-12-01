import { lazy, Suspense, useEffect } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { AppShell } from '@/components/AppShell'
import { RequireAuth } from '@/components/RequireAuth'
import { Editor } from '@/pages/Editor'
import { History } from '@/pages/History'
import { Login } from '@/pages/Login'
import { Settings } from '@/pages/Settings'
import { AuthProvider } from '@/contexts/AuthProvider'
import { OrcamentoProvider } from '@/contexts/OrcamentoProvider'
import { ConfigProvider } from '@/contexts/ConfigProvider'
import { useAuth } from '@/hooks/useAuth'
import { orcamentosQueryKey } from '@/hooks/useOrcamentos'
import { orcamentosService } from '@/services/firestoreOrcamentos'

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

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // O app é usado no balcão; refazer a leitura a cada troca de foco só gera
      // requisições. Mutações invalidam a lista explicitamente.
      refetchOnWindowFocus: false,
      retry: 2,
    },
    mutations: { retry: 1 },
  },
})

/**
 * Importa os orçamentos que estavam no localStorage para o Firestore no
 * primeiro acesso de cada navegador. Só roda com usuário autenticado e
 * invalida a lista para a primeira leitura já trazer os importados.
 */
function MigracaoOrcamentos() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const uid = user?.uid

  useEffect(() => {
    if (!uid) return
    let ativo = true

    void orcamentosService
      .migrarLocais(uid)
      .then((importados) => {
        if (ativo && importados > 0) {
          void queryClient.invalidateQueries({ queryKey: orcamentosQueryKey(uid) })
        }
      })
      .catch(() => {
        // Migração é melhor-esforço: falhar aqui não pode impedir o uso do app.
      })

    return () => {
      ativo = false
    }
  }, [uid, queryClient])

  return null
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider>
        <AuthProvider>
          <OrcamentoProvider>
            <MigracaoOrcamentos />
            <RouterProvider router={router} />
          </OrcamentoProvider>
        </AuthProvider>
      </ConfigProvider>
    </QueryClientProvider>
  )
}
