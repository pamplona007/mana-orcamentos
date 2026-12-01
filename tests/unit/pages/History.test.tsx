import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router-dom'
import { History } from '@/pages/History'
import { calcularTotais } from '@/utils/calculo'
import { salvarOrcamento } from '@/services/orcamentos'
import type { Orcamento, TotaisPorPlano } from '@/types/orcamento'
import { makeOrcamento, makeState, renderWithProviders } from '../../helpers'

function totaisDe(orcamento: Orcamento): TotaisPorPlano {
  const state = makeState({
    convidados: orcamento.convidados,
    desconto: orcamento.desconto,
    deslocamento: orcamento.deslocamento,
    pagamento: orcamento.pagamento,
  })
  return {
    premium: calcularTotais('premium', state),
    livreBebida: calcularTotais('livre-bebida', state),
    livreSemBebida: calcularTotais('livre-sem-bebida', state),
    unidade: calcularTotais('unidade', state),
  }
}

function semear(overrides: Parameters<typeof makeOrcamento>[0] = {}) {
  const orcamento = makeOrcamento(overrides)
  salvarOrcamento(orcamento, totaisDe(orcamento))
  return orcamento
}

function RotaAtual() {
  const { pathname } = useLocation()
  return <p data-testid="rota">{pathname}</p>
}

function montar() {
  return renderWithProviders(
    <>
      <History />
      <RotaAtual />
    </>,
    { route: '/history' },
  )
}

afterEach(() => {
  vi.useRealTimers()
})

describe('History — estado vazio', () => {
  it('mostra o convite para salvar o primeiro orçamento', () => {
    montar()

    expect(screen.getByRole('heading', { name: 'Histórico vazio' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir para o Preview' })).toHaveAttribute(
      'href',
      '/preview',
    )
  })
})

describe('History — lista e busca', () => {
  it('lista os orçamentos salvos agrupados por mês', () => {
    semear({ id: 'a', criadoEm: '2026-10-03T12:00:00.000Z', cliente: { nome: 'Maria Silva' } })
    semear({ id: 'b', criadoEm: '2026-11-02T12:00:00.000Z', cliente: { nome: 'João Souza' } })

    montar()

    expect(screen.getByRole('heading', { name: 'Outubro 2026' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Novembro 2026' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '2 orçamentos salvos' })).toBeInTheDocument()
  })

  it('usa o singular quando há um único orçamento', () => {
    semear()
    montar()

    expect(screen.getByRole('heading', { name: '1 orçamento salvo' })).toBeInTheDocument()
  })

  it('filtra pelo nome do cliente', async () => {
    const user = userEvent.setup()
    semear({ id: 'a', cliente: { nome: 'Maria Silva' } })
    semear({ id: 'b', cliente: { nome: 'João Souza' } })
    montar()

    await user.type(screen.getByRole('searchbox', { name: 'Buscar por cliente' }), 'João')

    expect(screen.getByText('João Souza')).toBeInTheDocument()
    expect(screen.queryByText('Maria Silva')).not.toBeInTheDocument()
  })

  it('avisa quando a busca não encontra nada', async () => {
    const user = userEvent.setup()
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await user.type(screen.getByRole('searchbox', { name: 'Buscar por cliente' }), 'zzz')

    expect(screen.getByText(/Nenhum resultado para "zzz"/)).toBeInTheDocument()
  })
})

describe('History — status do orçamento', () => {
  // Defeito registrado (PAMP-232, item 23 / PAMP-266, item 5): "Rascunho" é
  // uma janela arbitrária de 5 minutos, sem relação com a validade. Este teste
  // trava o comportamento atual; inverter quando o critério de produto mudar.
  it('marca como Rascunho um orçamento recém-criado', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-20T12:00:00.000Z'))
    semear({ criadoEm: '2026-11-20T12:00:00.000Z' })

    montar()

    expect(screen.getByText('Rascunho')).toBeInTheDocument()
  })

  it('marca como Válido um orçamento dentro da validade', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-20T12:00:00.000Z'))
    semear({ criadoEm: '2026-11-20T10:00:00.000Z' })

    montar()

    expect(screen.getByText('Válido')).toBeInTheDocument()
  })

  it('marca como Expirado um orçamento fora da validade', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-20T12:00:00.000Z'))
    semear({ criadoEm: '2026-11-17T10:00:00.000Z' })

    montar()

    expect(screen.getByText('Expirado')).toBeInTheDocument()
  })
})

describe('History — ações', () => {
  it('abre o orçamento no Preview', async () => {
    const user = userEvent.setup()
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await user.click(screen.getByRole('button', { name: 'Abrir orçamento de Maria Silva' }))

    await waitFor(() => expect(screen.getByTestId('rota')).toHaveTextContent('/preview'))
  })

  it('duplica o orçamento com sufixo "(cópia)"', async () => {
    const user = userEvent.setup()
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await user.click(screen.getByRole('button', { name: 'Duplicar orçamento de Maria Silva' }))

    expect(screen.getByText('Maria Silva (cópia)')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '2 orçamentos salvos' })).toBeInTheDocument()
  })

  it('exclui o orçamento após confirmação', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await user.click(screen.getByRole('button', { name: 'Excluir orçamento de Maria Silva' }))

    expect(screen.getByRole('heading', { name: 'Histórico vazio' })).toBeInTheDocument()
  })

  it('mantém o orçamento quando a exclusão é cancelada', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await user.click(screen.getByRole('button', { name: 'Excluir orçamento de Maria Silva' }))

    expect(screen.getByText('Maria Silva')).toBeInTheDocument()
  })

  it('reenvia pelo WhatsApp com o telefone do orçamento', async () => {
    const user = userEvent.setup()
    const abrir = vi.spyOn(window, 'open').mockReturnValue(null)
    semear({
      cliente: { nome: 'Maria Silva', whatsapp: '(85) 99999-8888' },
      evento: { data: '2026-11-15', cidadeBairro: 'Fortaleza, Aldeota', observacoes: '' },
    })
    montar()

    await user.click(
      screen.getByRole('button', { name: 'Reenviar para Maria Silva no WhatsApp' }),
    )

    expect(abrir).toHaveBeenCalledTimes(1)
    const url = new URL(String(abrir.mock.calls[0]?.[0]))
    expect(url.origin + url.pathname).toBe('https://wa.me/')
    expect(url.searchParams.get('phone')).toBe('5585999998888')
    expect(url.searchParams.get('text')).toContain('Maria Silva')
  })

  // Regressão (PAMP-232 #14): a condição do WhatsApp deriva o percentual da
  // config em vez de fixar "15%".
  it('deriva o percentual de desconto à vista da config', async () => {
    const user = userEvent.setup()
    const abrir = vi.spyOn(window, 'open').mockReturnValue(null)
    semear({
      cliente: { nome: 'Maria Silva', whatsapp: '(85) 99999-8888' },
      pagamento: 'pix',
    })
    renderWithProviders(
      <>
        <History />
        <RotaAtual />
      </>,
      { route: '/history', config: { pdf: { adicionais: { descontoAvista: 0.2 } } } },
    )

    await user.click(
      screen.getByRole('button', { name: 'Reenviar para Maria Silva no WhatsApp' }),
    )

    const url = new URL(String(abrir.mock.calls[0]?.[0]))
    expect(url.searchParams.get('text')).toContain('à vista no Pix com 20% de desconto')
  })

  it('usa a condição "à vista no Pix" e omite a data quando não há data', async () => {
    const user = userEvent.setup()
    const abrir = vi.spyOn(window, 'open').mockReturnValue(null)
    semear({
      cliente: { nome: 'Maria Silva', whatsapp: '(85) 99999-8888' },
      evento: { data: '', cidadeBairro: 'Fortaleza', observacoes: '' },
      pagamento: 'pix',
    })
    montar()

    await user.click(
      screen.getByRole('button', { name: 'Reenviar para Maria Silva no WhatsApp' }),
    )

    const url = new URL(String(abrir.mock.calls[0]?.[0]))
    const texto = url.searchParams.get('text') ?? ''
    expect(texto).toContain('à vista no Pix com 15% de desconto')
    expect(texto).not.toMatch(/de\s+\d{1,2} de \w+ de \d{4}/)
  })

  it('rola a lista até o orçamento pelo botão "Abrir" do item', async () => {
    const user = userEvent.setup()
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await user.click(screen.getByRole('button', { name: 'Abrir' }))

    await waitFor(() => expect(screen.getByTestId('rota')).toHaveTextContent('/preview'))
  })
})
