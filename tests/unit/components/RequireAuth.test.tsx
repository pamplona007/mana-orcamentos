import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { RequireAuth } from '@/components/RequireAuth'
import { AuthContext, type AuthCtx } from '@/contexts/authContext'

function valorAuth(overrides: Partial<AuthCtx> = {}): AuthCtx {
  return {
    user: null,
    loading: false,
    signIn: vi.fn().mockResolvedValue(undefined),
    signUp: vi.fn().mockResolvedValue(undefined),
    signOut: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  }
}

function DestinoLogin() {
  const location = useLocation()
  const state = location.state as { from?: string } | null
  return <p>login a partir de {state?.from ?? 'nada'}</p>
}

function montar(auth: AuthCtx, rota = '/history?busca=maria#lista') {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[rota]}>
        <Routes>
          <Route path="/login" element={<DestinoLogin />} />
          <Route
            path="*"
            element={
              <RequireAuth>
                <p>conteúdo protegido</p>
              </RequireAuth>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('RequireAuth', () => {
  it('mostra o estado de carregamento enquanto a sessão resolve', () => {
    montar(valorAuth({ loading: true }))
    expect(screen.getByRole('status')).toHaveTextContent(/Carregando sua sessão/)
    expect(screen.queryByText('conteúdo protegido')).not.toBeInTheDocument()
  })

  it('redireciona para /login guardando o destino com busca e hash', () => {
    montar(valorAuth({ user: null }))

    expect(screen.getByText('login a partir de /history?busca=maria#lista')).toBeInTheDocument()
    expect(screen.queryByText('conteúdo protegido')).not.toBeInTheDocument()
  })

  it('renderiza o conteúdo quando há usuário', () => {
    montar(valorAuth({ user: { uid: 'uid-1', email: 'atendente@mana.test' } }))

    expect(screen.getByText('conteúdo protegido')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
