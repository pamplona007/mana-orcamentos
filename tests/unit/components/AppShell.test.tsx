import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useOutletContext } from 'react-router-dom'
import { AppShell, type AppShellCtx } from '@/components/AppShell'
import { NAVIGATION } from '@/config/navigation'
import { AuthContext, type AuthCtx } from '@/contexts/authContext'

function montar(props: Parameters<typeof AppShell>[0] = {}, route = '/') {
  render(
    <MemoryRouter initialEntries={[route]}>
      <AppShell {...props} />
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.useRealTimers()
})

describe('AppShell', () => {
  it('renderiza o logo e a tagline da Maná', () => {
    montar()
    expect(screen.getByText('Maná Pizzas')).toBeInTheDocument()
    expect(screen.getByText('Pizzas & Eventos')).toBeInTheDocument()
  })

  it('renderiza os links de navegação', () => {
    montar()
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' })
    expect(within(nav).getAllByRole('link', { name: /editor/i })).toHaveLength(2)
    expect(within(nav).queryAllByRole('link', { name: /preview/i })).toHaveLength(0)
    expect(within(nav).getAllByRole('link', { name: /histórico/i })).toHaveLength(2)
    expect(within(nav).getByRole('link', { name: /configurações/i })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: /orçamentos/i })).toBeInTheDocument()
  })

  it('renderiza a navegação a partir do registro, agrupada por seção', () => {
    montar()

    expect(
      screen.getByRole('group', { name: 'Rodízio em casa' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Ilha de pizzas' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Gestão' })).toBeInTheDocument()

    // Nenhum link é escrito à mão no AppShell: todos vêm de NAVIGATION.
    for (const section of NAVIGATION) {
      const grupo = screen.getByRole('group', { name: section.label })
      for (const item of section.items) {
        expect(
          within(grupo).getByRole('link', { name: item.label }),
        ).toHaveAttribute('href', item.path)
      }
    }
  })

  it('expõe o botão de menu com estado acessível e abre/fecha o drawer', async () => {
    const user = userEvent.setup()
    montar()

    const abrir = screen.getByRole('button', { name: 'Abrir menu de navegação' })
    expect(abrir).toHaveAttribute('aria-expanded', 'false')
    expect(abrir).toHaveAttribute('aria-controls', 'primary-navigation')
    expect(
      screen.queryByRole('button', { name: 'Fechar menu de navegação' }),
    ).not.toBeInTheDocument()

    await user.click(abrir)

    expect(abrir).toHaveAttribute('aria-expanded', 'true')
    const fechar = screen.getByRole('button', { name: 'Fechar menu de navegação' })

    await user.click(fechar)
    expect(abrir).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByRole('button', { name: 'Fechar menu de navegação' }),
    ).not.toBeInTheDocument()
  })

  it('fecha o drawer com Escape e devolve o foco ao botão de menu', async () => {
    const user = userEvent.setup()
    montar()

    const abrir = screen.getByRole('button', { name: 'Abrir menu de navegação' })
    await user.click(abrir)
    expect(abrir).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('button', { name: 'Fechar menu de navegação' })).not.toBeInTheDocument()
    await waitFor(() => expect(document.activeElement).toBe(abrir))
  })

  it('leva o foco para dentro da sidebar ao abrir o drawer', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(screen.getByRole('button', { name: 'Abrir menu de navegação' }))

    await waitFor(() =>
      expect(
        screen.getByRole('link', { name: 'Maná Pizzas & Eventos, início' }),
      ).toHaveFocus(),
    )
  })

  it('contém o foco no drawer com Tab (do último para o primeiro item)', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(screen.getByRole('button', { name: 'Abrir menu de navegação' }))
    await waitFor(() =>
      expect(
        screen.getByRole('link', { name: 'Maná Pizzas & Eventos, início' }),
      ).toHaveFocus(),
    )

    const tema = screen.getByRole('button', { name: 'Trocar para tema claro' })
    tema.focus()
    fireEvent.keyDown(window, { key: 'Tab' })

    expect(
      screen.getByRole('link', { name: 'Maná Pizzas & Eventos, início' }),
    ).toHaveFocus()
  })

  it('fecha o drawer ao navegar por um link', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(screen.getByRole('button', { name: 'Abrir menu de navegação' }))
    expect(screen.getByRole('button', { name: 'Fechar menu de navegação' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /configurações/i }))

    expect(
      screen.queryByRole('button', { name: 'Fechar menu de navegação' }),
    ).not.toBeInTheDocument()
  })

  it('expõe a navegação principal como landmark rotulado', () => {
    montar()
    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument()
  })

  it('mostra o badge "Salvo" quando initialShowSavedBadge é true', () => {
    montar({ initialShowSavedBadge: true })
    expect(screen.getByText('Salvo')).toBeInTheDocument()
  })

  it('anuncia o badge "Salvo" como status para leitores de tela', () => {
    montar()
    const badge = screen.getByTestId('saved-badge')
    expect(badge).toHaveAttribute('role', 'status')
    expect(badge).toHaveAttribute('aria-live', 'polite')
  })

  it('mostra o badge quando o Preview sinaliza que salvou', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DispararSalvar />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('saved-badge')).toHaveAttribute('data-saved-visible', 'false')

    await user.click(screen.getByRole('button', { name: 'sinalizar salvo' }))
    expect(screen.getByTestId('saved-badge')).toHaveAttribute('data-saved-visible', 'true')
  })

  it('esconde o badge "Salvo" automaticamente após o timeout', () => {
    vi.useFakeTimers()
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DispararSalvar />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'sinalizar salvo' }))
    expect(screen.getByTestId('saved-badge')).toHaveAttribute('data-saved-visible', 'true')

    act(() => {
      vi.advanceTimersByTime(1600)
    })

    expect(screen.getByTestId('saved-badge')).toHaveAttribute('data-saved-visible', 'false')
  })

  it('esconde o badge inicial (via prop) automaticamente após o timeout', () => {
    vi.useFakeTimers()
    montar({ initialShowSavedBadge: true })

    expect(screen.getByTestId('saved-badge')).toHaveAttribute('data-saved-visible', 'true')

    act(() => {
      vi.advanceTimersByTime(1600)
    })

    expect(screen.getByTestId('saved-badge')).toHaveAttribute('data-saved-visible', 'false')
  })

  it('não reinicia a janela de 1,6 s em salvamentos repetidos', () => {
    vi.useFakeTimers()
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DispararSalvar />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )
    const badge = () => screen.getByTestId('saved-badge')

    fireEvent.click(screen.getByRole('button', { name: 'sinalizar salvo' }))
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(badge()).toHaveAttribute('data-saved-visible', 'true')

    // Um segundo salvamento dentro da janela não estende a visibilidade:
    // o badge some 1,6 s após o primeiro (comportamento original).
    fireEvent.click(screen.getByRole('button', { name: 'sinalizar salvo' }))
    act(() => {
      vi.advanceTimersByTime(600)
    })
    expect(badge()).toHaveAttribute('data-saved-visible', 'false')
  })

  it('começa no tema escuro e o botão oferece trocar para o claro', () => {
    montar()
    expect(
      screen.getByRole('button', { name: 'Trocar para tema claro' }),
    ).toBeInTheDocument()
    expect(document.documentElement.dataset['theme']).toBe('dark')
  })

  // Regressão (PAMP-232 #24): o toggle usa ícones Tabler, não glifos de texto.
  it('usa um ícone no toggle de tema, não glifos ☀/☾', () => {
    montar()
    const toggle = screen.getByRole('button', { name: 'Trocar para tema claro' })

    expect(toggle.querySelector('svg')).not.toBeNull()
    expect(toggle.textContent).not.toMatch(/[☀☾]/)
  })

  it('alterna para o tema claro e troca o aria-label do botão', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(screen.getByRole('button', { name: 'Trocar para tema claro' }))

    expect(document.documentElement.dataset['theme']).toBe('light')
    expect(
      screen.getByRole('button', { name: 'Trocar para tema escuro' }),
    ).toBeInTheDocument()
  })

  it('persiste o tema escolhido no localStorage', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(screen.getByRole('button', { name: 'Trocar para tema claro' }))

    expect(window.localStorage.getItem('mana:theme')).toBe('light')
  })

  it('marca como ativo apenas o link da rota atual', () => {
    montar({}, '/rodizio/historico')
    const grupo = screen.getByRole('group', { name: 'Rodízio em casa' })

    expect(within(grupo).getByRole('link', { name: /histórico/i })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(grupo).getByRole('link', { name: /editor/i })).not.toHaveAttribute('aria-current')
  })

  it('atualiza o link ativo ao navegar', async () => {
    const user = userEvent.setup()
    montar({}, '/rodizio')
    const grupoRodizio = screen.getByRole('group', { name: 'Rodízio em casa' })

    expect(within(grupoRodizio).getByRole('link', { name: /editor/i })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await user.click(screen.getByRole('link', { name: /configurações/i }))

    expect(screen.getByRole('link', { name: /configurações/i })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(grupoRodizio).getByRole('link', { name: /editor/i })).not.toHaveAttribute('aria-current')
  })

  it('leva ao editor pelo logo', () => {
    montar({}, '/settings')
    expect(
      screen.getByRole('link', { name: 'Maná Pizzas & Eventos, início' }),
    ).toHaveAttribute('href', '/')
  })
})

function DispararSalvar() {
  const ctx = useOutletContext<AppShellCtx>()
  return (
    <button type="button" onClick={ctx.showSavedBadge}>
      sinalizar salvo
    </button>
  )
}

describe('AppShell — conta do usuário', () => {
  function montarComConta(auth: AuthCtx) {
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/']}>
          <AppShell />
        </MemoryRouter>
      </AuthContext.Provider>,
    )
  }

  it('mostra o e-mail do usuário logado e o botão de sair', () => {
    montarComConta({
      user: { uid: 'u1', email: 'atendente@mana.test' },
      loading: false,
      signIn: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
    })

    expect(screen.getByText('atendente@mana.test')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sair da conta' })).toBeInTheDocument()
  })

  it('encerra a sessão ao clicar em Sair', async () => {
    const user = userEvent.setup()
    const signOut = vi.fn().mockResolvedValue(undefined)
    montarComConta({
      user: { uid: 'u1', email: 'atendente@mana.test' },
      loading: false,
      signIn: vi.fn(),
      signUp: vi.fn(),
      signOut,
    })

    await user.click(screen.getByRole('button', { name: 'Sair da conta' }))

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1))
  })

  it('não derruba o shell quando o signOut falha', async () => {
    const user = userEvent.setup()
    const signOut = vi.fn().mockRejectedValue(new Error('rede'))
    montarComConta({
      user: { uid: 'u1', email: 'atendente@mana.test' },
      loading: false,
      signIn: vi.fn(),
      signUp: vi.fn(),
      signOut,
    })

    await user.click(screen.getByRole('button', { name: 'Sair da conta' }))

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1))
    expect(screen.getByText('atendente@mana.test')).toBeInTheDocument()
  })


  it('esconde itens que exigem autenticação quando o provider está sem usuário', () => {
    render(
      <AuthContext.Provider
        value={{
          user: null,
          loading: false,
          signIn: vi.fn(),
          signUp: vi.fn(),
          signOut: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={['/']}>
          <AppShell />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    const navegacao = screen.getByRole('navigation', { name: 'Navegação principal' })
    expect(navegacao).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Editor' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Orçamentos' })).not.toBeInTheDocument()
  })

  it('não mostra a conta sem contexto de autenticação', () => {
    montar()
    expect(screen.queryByRole('button', { name: 'Sair da conta' })).not.toBeInTheDocument()
  })
})
