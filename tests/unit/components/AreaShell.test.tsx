import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes, useOutletContext } from 'react-router-dom'
import { AreaShell } from '@/components/AreaShell'
import { HistoryEmpty } from '@/components/HistoryEmpty'
import type { AppShellCtx } from '@/components/AppShell'

function montar(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/orcamentos" element={<AreaShell areaId="orcamentos" />}>
          <Route index element={<p>conteúdo da lista</p>} />
          <Route path="novo" element={<p>conteúdo do novo orçamento</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('AreaShell', () => {
  it('renderiza o cabeçalho e a subnavegação da área', () => {
    montar('/orcamentos')

    expect(screen.getByRole('heading', { level: 1, name: 'Orçamentos' })).toBeInTheDocument()
    expect(
      screen.getByRole('navigation', { name: 'Navegação da área Orçamentos' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Lista' })).toHaveAttribute('href', '/orcamentos')
    expect(screen.getByRole('link', { name: 'Novo orçamento' })).toHaveAttribute(
      'href',
      '/orcamentos/novo',
    )
    expect(screen.getByText('conteúdo da lista')).toBeInTheDocument()
  })

  it('destaca a lista na rota índice da área', () => {
    montar('/orcamentos')

    expect(screen.getByRole('link', { name: 'Lista' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Novo orçamento' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('destaca a página filha e mantém a área ativa', async () => {
    const user = userEvent.setup()
    montar('/orcamentos')

    await user.click(screen.getByRole('link', { name: 'Novo orçamento' }))

    expect(screen.getByText('conteúdo do novo orçamento')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Novo orçamento' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: 'Lista' })).not.toHaveAttribute('aria-current')
  })

  it('repassa o contexto do AppShell para as páginas da área', () => {
    render(
      <MemoryRouter initialEntries={['/orcamentos']}>
        <Routes>
          <Route
            element={<Outlet context={{ showSavedBadge: () => {} } satisfies AppShellCtx} />}
          >
            <Route path="/orcamentos" element={<AreaShell areaId="orcamentos" />}>
              <Route index element={<SondaContexto />} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('com contexto')).toBeInTheDocument()
  })

  it('mantém um único h1 quando a página filha tem título próprio', () => {
    render(
      <MemoryRouter initialEntries={['/orcamentos']}>
        <Routes>
          <Route path="/orcamentos" element={<AreaShell areaId="orcamentos" />}>
            <Route index element={<HistoryEmpty />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 2, name: 'Histórico vazio' })).toBeInTheDocument()
  })

  it('falha de forma explícita para uma área não registrada', () => {
    const original = console.error
    console.error = () => {}
    expect(() =>
      render(
        <MemoryRouter>
          <AreaShell areaId="inexistente" />
        </MemoryRouter>,
      ),
    ).toThrow(/Área de navegação desconhecida/)
    console.error = original
  })
})

function SondaContexto() {
  const ctx = useOutletContext<AppShellCtx | null>()
  return <p>{ctx ? 'com contexto' : 'sem contexto'}</p>
}
