import { describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const mocks = vi.hoisted(() => ({
  observarAuth: vi.fn(),
  configurarPersistencia: vi.fn(),
  entrar: vi.fn(),
  cadastrar: vi.fn(),
  sair: vi.fn(),
}))

vi.mock('@/services/auth', () => ({
  authService: {
    observarAuth: mocks.observarAuth,
    configurarPersistencia: mocks.configurarPersistencia,
    entrar: mocks.entrar,
    cadastrar: mocks.cadastrar,
    sair: mocks.sair,
  },
}))

import { AuthProvider } from '@/contexts/AuthProvider'
import { useAuth } from '@/hooks/useAuth'

const usuario = { uid: 'uid-1', email: 'atendente@mana.test' }

function Sonda() {
  const { user, loading, signIn, signUp, signOut } = useAuth()
  return (
    <div>
      <p data-testid="loading">{String(loading)}</p>
      <p data-testid="email">{user?.email ?? 'sem-usuario'}</p>
      <button onClick={() => void signIn('a@b.com', 'segredo1')}>entrar</button>
      <button onClick={() => void signUp('c@d.com', 'segredo1')}>cadastrar</button>
      <button onClick={() => void signOut()}>sair</button>
    </div>
  )
}

function montar() {
  return render(
    <AuthProvider>
      <Sonda />
    </AuthProvider>,
  )
}

function configurarObserver(usuarioInicial: typeof usuario | null = usuario) {
  mocks.observarAuth.mockImplementation((observador: (u: typeof usuario | null) => void) => {
    observador(usuarioInicial)
    return () => {}
  })
}

describe('AuthProvider', () => {
  it('assina o estado de auth e expõe o usuário', async () => {
    configurarObserver()
    mocks.configurarPersistencia.mockResolvedValue(undefined)
    montar()

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))
    expect(screen.getByTestId('email')).toHaveTextContent('atendente@mana.test')
    expect(mocks.configurarPersistencia).toHaveBeenCalled()
  })

  it('expõe sessão nula quando o SDK não tem usuário', async () => {
    configurarObserver(null)
    mocks.configurarPersistencia.mockResolvedValue(undefined)
    montar()

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))
    expect(screen.getByTestId('email')).toHaveTextContent('sem-usuario')
  })

  it('segue para a assinatura mesmo se a persistência falhar', async () => {
    configurarObserver()
    mocks.configurarPersistencia.mockRejectedValue(new Error('sem persistência'))
    montar()

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))
    expect(screen.getByTestId('email')).toHaveTextContent('atendente@mana.test')
  })

  it('não fica preso carregando se o SDK estiver indisponível', async () => {
    mocks.configurarPersistencia.mockResolvedValue(undefined)
    mocks.observarAuth.mockImplementation(() => {
      throw new Error('Firebase sem config')
    })
    montar()

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))
    expect(screen.getByTestId('email')).toHaveTextContent('sem-usuario')
  })

  it('signIn atualiza o usuário', async () => {
    const user = userEvent.setup()
    configurarObserver(null)
    mocks.configurarPersistencia.mockResolvedValue(undefined)
    mocks.entrar.mockResolvedValue(usuario)
    montar()

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))
    await user.click(screen.getByRole('button', { name: 'entrar' }))

    await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('atendente@mana.test'))
    expect(mocks.entrar).toHaveBeenCalledWith('a@b.com', 'segredo1')
  })

  it('signUp atualiza o usuário', async () => {
    const user = userEvent.setup()
    configurarObserver(null)
    mocks.configurarPersistencia.mockResolvedValue(undefined)
    mocks.cadastrar.mockResolvedValue({ uid: 'uid-2', email: 'c@d.com' })
    montar()

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))
    await user.click(screen.getByRole('button', { name: 'cadastrar' }))

    await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('c@d.com'))
    expect(mocks.cadastrar).toHaveBeenCalledWith('c@d.com', 'segredo1')
  })

  it('signOut limpa o usuário', async () => {
    const user = userEvent.setup()
    configurarObserver()
    mocks.configurarPersistencia.mockResolvedValue(undefined)
    mocks.sair.mockResolvedValue(undefined)
    montar()

    await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('atendente@mana.test'))
    await user.click(screen.getByRole('button', { name: 'sair' }))

    await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('sem-usuario'))
    expect(mocks.sair).toHaveBeenCalled()
  })

  it('cancela a assinatura ao desmontar', async () => {
    const cancelar = vi.fn()
    mocks.configurarPersistencia.mockResolvedValue(undefined)
    mocks.observarAuth.mockImplementation((observador: (u: typeof usuario | null) => void) => {
      observador(usuario)
      return cancelar
    })

    const { unmount } = montar()
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))

    unmount()

    expect(cancelar).toHaveBeenCalled()
  })

  it('ignora atualizações do observador depois de desmontar', async () => {
    let notificar: ((u: typeof usuario | null) => void) | undefined
    const cancelar = vi.fn()
    mocks.configurarPersistencia.mockResolvedValue(undefined)
    mocks.observarAuth.mockImplementation((observador: (u: typeof usuario | null) => void) => {
      notificar = observador
      return cancelar
    })

    const { unmount } = montar()
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('true'))
    unmount()

    act(() => notificar?.(usuario))

    expect(cancelar).toHaveBeenCalled()
  })
})

describe('useAuth fora do provider', () => {
  it('lança erro explicativo', () => {
    expect(() => render(<Sonda />)).toThrow(/must be used within AuthProvider/)
  })
})
