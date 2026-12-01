import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useOutletContext } from 'react-router-dom'
import { AppShell, type AppShellCtx } from '@/components/AppShell'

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
    expect(screen.getByText('Rodízio em casa')).toBeInTheDocument()
  })

  it('renderiza os links de navegação', () => {
    montar()
    expect(screen.getByRole('link', { name: /editor/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /preview/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /histórico/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /configurações/i })).toBeInTheDocument()
  })

  it('expõe a navegação principal como landmark rotulado', () => {
    montar()
    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument()
  })

  it('mostra o badge "Salvo" quando showSavedBadge é true', () => {
    montar({ showSavedBadge: true })
    expect(screen.getByText('Salvo')).toBeInTheDocument()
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
    montar({ showSavedBadge: true })

    expect(screen.getByTestId('saved-badge')).toHaveAttribute('data-saved-visible', 'true')

    act(() => {
      vi.advanceTimersByTime(1600)
    })

    expect(screen.getByTestId('saved-badge')).toHaveAttribute('data-saved-visible', 'false')
  })

  it('estende o badge quando um novo salvamento acontece antes do timeout', () => {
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

    fireEvent.click(screen.getByRole('button', { name: 'sinalizar salvo' }))
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    // 2000 ms desde o primeiro clique, mas só 1000 ms desde o segundo.
    expect(badge()).toHaveAttribute('data-saved-visible', 'true')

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
    montar({}, '/history')

    expect(screen.getByRole('link', { name: /histórico/i })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: /editor/i })).not.toHaveAttribute('aria-current')
  })

  it('atualiza o link ativo ao navegar', async () => {
    const user = userEvent.setup()
    montar({}, '/')

    expect(screen.getByRole('link', { name: /editor/i })).toHaveAttribute('aria-current', 'page')

    await user.click(screen.getByRole('link', { name: /configurações/i }))

    expect(screen.getByRole('link', { name: /configurações/i })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: /editor/i })).not.toHaveAttribute('aria-current')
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
