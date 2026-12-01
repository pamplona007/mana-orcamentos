import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { AuthUser } from '@/types/auth'

type Observador = (usuario: AuthUser | null) => void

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
import { OrcamentoProvider } from '@/contexts/OrcamentoProvider'
import { useOrcamento } from '@/hooks/useOrcamento'

const usuario: AuthUser = { uid: 'u1', email: 'atendente@mana.test' }

let notificar: Observador | undefined

function montar(usuarioInicial: AuthUser | null) {
  mocks.configurarPersistencia.mockResolvedValue(undefined)
  mocks.observarAuth.mockImplementation((observador: Observador) => {
    notificar = observador
    observador(usuarioInicial)
    return () => {}
  })

  return render(
    <AuthProvider>
      <OrcamentoProvider>
        <Sonda />
      </OrcamentoProvider>
    </AuthProvider>,
  )
}

function Sonda() {
  const { state, setCliente } = useOrcamento()
  return (
    <div>
      <p data-testid="nome">{state.cliente.nome}</p>
      <button onClick={() => setCliente({ nome: 'Cliente Antigo', whatsapp: '' })}>
        preencher
      </button>
    </div>
  )
}

async function preencherRascunho() {
  const user = userEvent.setup()
  await waitFor(() => expect(mocks.observarAuth).toHaveBeenCalled())
  await user.click(screen.getByRole('button', { name: 'preencher' }))
  expect(screen.getByTestId('nome')).toHaveTextContent('Cliente Antigo')
}

describe('rascunho ao deslogar', () => {
  beforeEach(() => {
    notificar = undefined
  })

  it('limpa o rascunho quando o Firebase encerra a sessão fora do botão Sair', async () => {
    montar(usuario)
    await preencherRascunho()

    act(() => notificar?.(null))

    await waitFor(() => expect(screen.getByTestId('nome')).toHaveTextContent(''))
  })

  it('mantém o rascunho quando o usuário continua autenticado', async () => {
    montar(usuario)
    await preencherRascunho()

    act(() => notificar?.(usuario))

    expect(screen.getByTestId('nome')).toHaveTextContent('Cliente Antigo')
  })

  it('não limpa na montagem anônima (sem transição de usuário)', async () => {
    montar(null)
    await preencherRascunho()

    act(() => notificar?.(null))

    expect(screen.getByTestId('nome')).toHaveTextContent('Cliente Antigo')
  })
})
