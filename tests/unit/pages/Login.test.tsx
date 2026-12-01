import { describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Login } from '@/pages/Login'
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

function Destino() {
  const location = useLocation()
  return <p>destino:{`${location.pathname}${location.search}`}</p>
}

type Entrada = string | { pathname: string; state: unknown }

function montar(auth: AuthCtx, entrada: Entrada = '/login') {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[entrada as never]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Destino />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

function botaoEnviar(nome: string) {
  const form = screen.getByRole('form', { name: 'Acesso à conta' })
  return within(form).getByRole('button', { name: nome })
}

async function preencher(email: string, senha: string, confirmacao?: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('E-mail'), email)
  await user.type(screen.getByLabelText('Senha'), senha)
  if (confirmacao !== undefined) {
    await user.type(screen.getByLabelText('Confirmar senha'), confirmacao)
  }
  return user
}

describe('Login', () => {
  it('abre no modo entrar', () => {
    montar(valorAuth())
    expect(screen.getByRole('heading', { name: 'Entrar na área administrativa' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Confirmar senha')).not.toBeInTheDocument()
    expect(botaoEnviar('Entrar')).toBeInTheDocument()
  })

  it('alterna para o modo criar conta e mostra a confirmação de senha', async () => {
    const user = userEvent.setup()
    montar(valorAuth())

    await user.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(screen.getByRole('heading', { name: 'Criar conta da equipe' })).toBeInTheDocument()
    expect(screen.getByLabelText('Confirmar senha')).toBeInTheDocument()
    expect(botaoEnviar('Criar conta')).toBeInTheDocument()
  })

  it('mostra o estado de carregamento da sessão', () => {
    montar(valorAuth({ loading: true, user: { uid: 'u', email: 'a@b.com' } }))
    expect(screen.getByRole('status')).toHaveTextContent(/Carregando sua sessão/)
    expect(screen.queryByLabelText('E-mail')).not.toBeInTheDocument()
  })

  it('valida o e-mail antes de chamar o Firebase', async () => {
    const auth = valorAuth()
    montar(auth)
    const user = await preencher('sem-arroba', 'segredo1')

    await user.click(botaoEnviar('Entrar'))

    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument()
    expect(auth.signIn).not.toHaveBeenCalled()
  })

  it('valida a senha obrigatória no login', async () => {
    montar(valorAuth())
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('E-mail'), 'atendente@mana.test')

    await user.click(botaoEnviar('Entrar'))

    expect(await screen.findByText('Informe sua senha')).toBeInTheDocument()
  })

  it('entra com credenciais válidas', async () => {
    const auth = valorAuth()
    montar(auth)
    const user = await preencher('  atendente@mana.test  ', 'segredo1')

    await user.click(botaoEnviar('Entrar'))

    await waitFor(() =>
      expect(auth.signIn).toHaveBeenCalledWith('atendente@mana.test', 'segredo1'),
    )
  })

  it('traduz credencial inválida para pt-BR sem vazar o erro técnico', async () => {
    const auth = valorAuth({
      signIn: vi.fn().mockRejectedValue({ code: 'auth/invalid-credential' }),
    })
    montar(auth)
    const user = await preencher('atendente@mana.test', 'errada123')

    await user.click(botaoEnviar('Entrar'))

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.')
  })

  it('mostra erro de rede em pt-BR', async () => {
    const auth = valorAuth({
      signIn: vi.fn().mockRejectedValue({ code: 'auth/network-request-failed' }),
    })
    montar(auth)
    const user = await preencher('atendente@mana.test', 'segredo1')

    await user.click(botaoEnviar('Entrar'))

    expect(await screen.findByRole('alert')).toHaveTextContent(/Falha de conexão/)
  })

  it('cria conta com senha confirmada', async () => {
    const auth = valorAuth()
    montar(auth)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Criar conta' }))
    await preencher('novo@mana.test', 'segredo1', 'segredo1')
    await user.click(botaoEnviar('Criar conta'))

    await waitFor(() => expect(auth.signUp).toHaveBeenCalledWith('novo@mana.test', 'segredo1'))
  })

  it('impede cadastro com senha fraca', async () => {
    const auth = valorAuth()
    montar(auth)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Criar conta' }))
    await preencher('novo@mana.test', '123', '123')
    await user.click(botaoEnviar('Criar conta'))

    expect(await screen.findByText('A senha precisa ter ao menos 6 caracteres')).toBeInTheDocument()
    expect(auth.signUp).not.toHaveBeenCalled()
  })

  it('impede cadastro quando as senhas não coincidem', async () => {
    montar(valorAuth())
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Criar conta' }))
    await preencher('novo@mana.test', 'segredo1', 'outrovalor')
    await user.click(botaoEnviar('Criar conta'))

    expect(await screen.findByText('As senhas não coincidem')).toBeInTheDocument()
  })

  it('mostra e depois limpa o erro ao trocar de modo', async () => {
    const auth = valorAuth({
      signIn: vi.fn().mockRejectedValue({ code: 'auth/too-many-requests' }),
    })
    montar(auth)
    const user = await preencher('atendente@mana.test', 'segredo1')

    await user.click(botaoEnviar('Entrar'))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Muitas tentativas/)

    await user.click(screen.getByRole('button', { name: 'Criar conta' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('desabilita o botão e mostra "Entrando…" durante o envio', async () => {
    let resolver: (() => void) | undefined
    const signIn = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolver = resolve
        }),
    )
    montar(valorAuth({ signIn }))
    const user = await preencher('atendente@mana.test', 'segredo1')

    await user.click(botaoEnviar('Entrar'))

    expect(await screen.findByText('Entrando…')).toBeInTheDocument()
    const enviando = botaoEnviar('Entrando…')
    expect(enviando).toBeDisabled()
    expect(enviando).toHaveAttribute('aria-busy', 'true')

    await act(async () => {
      resolver?.()
    })
    await waitFor(() => expect(botaoEnviar('Entrar')).toBeEnabled())
  })

  it('volta ao destino guardado depois do login', async () => {
    montar(valorAuth({ user: { uid: 'u', email: 'a@b.com' } }), {
      pathname: '/login',
      state: { from: '/settings?aba=precos' },
    })

    expect(await screen.findByText('destino:/settings?aba=precos')).toBeInTheDocument()
  })

  it('cai na raiz quando não há destino guardado', async () => {
    montar(valorAuth({ user: { uid: 'u', email: 'a@b.com' } }))
    expect(await screen.findByText('destino:/')).toBeInTheDocument()
  })

  it.each([
    ['estado textual', 'texto', '/'],
    ['from não textual', { from: 42 }, '/'],
    ['from protocolo-relativo', { from: '//evil.com' }, '/'],
    ['from absoluto', { from: 'https://evil.com' }, '/'],
    ['from interno', { from: '/history' }, '/history'],
  ])('valida o destino vindo do estado: %s', async (_nome, state, esperado) => {
    montar(valorAuth({ user: { uid: 'u', email: 'a@b.com' } }), {
      pathname: '/login',
      state,
    })

    expect(await screen.findByText(`destino:${esperado}`)).toBeInTheDocument()
  })
})
