import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router-dom'
import type { OrcamentoRodizio, TotaisPorPlano } from '@/types/orcamento'

vi.mock('@/services/firestoreOrcamentos', async () => {
  const { fakeOrcamentosService } = await import('../../helpers/fakeOrcamentos')
  return { orcamentosService: fakeOrcamentosService }
})

import { History } from '@/pages/History'
import { calcularTotais } from '@/utils/calculo'
import { formatBRL } from '@/utils/money'
import { makeOrcamento, makeState, renderWithProviders } from '../../helpers'
import {
  definirFalhaFake,
  resetFakeOrcamentos,
  semearFake,
} from '../../helpers/fakeOrcamentos'

function totaisDe(orcamento: OrcamentoRodizio): TotaisPorPlano {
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
  semearFake({ ...orcamento, totais: totaisDe(orcamento) })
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
    { route: '/rodizio/historico' },
  )
}

beforeEach(() => {
  resetFakeOrcamentos()
})

describe('History — estado vazio', () => {
  it('mostra o convite para salvar o primeiro orçamento', async () => {
    montar()

    expect(
      await screen.findByRole('heading', { name: 'Histórico vazio' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir para o Preview' })).toHaveAttribute(
      'href',
      '/rodizio/preview',
    )
  })
})

describe('History — lista e busca', () => {
  it('lista os orçamentos salvos agrupados por mês', async () => {
    semear({ id: 'a', criadoEm: '2026-10-03T12:00:00.000Z', cliente: { nome: 'Maria Silva' } })
    semear({ id: 'b', criadoEm: '2026-11-02T12:00:00.000Z', cliente: { nome: 'João Souza' } })

    montar()

    expect(
      await screen.findByRole('heading', { name: '2 orçamentos salvos' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Outubro 2026' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Novembro 2026' })).toBeInTheDocument()
  })

  it('usa o singular quando há um único orçamento', async () => {
    semear()
    montar()

    expect(
      await screen.findByRole('heading', { name: '1 orçamento salvo' }),
    ).toBeInTheDocument()
  })

  it('filtra pelo nome do cliente', async () => {
    const user = userEvent.setup()
    semear({ id: 'a', cliente: { nome: 'Maria Silva' } })
    semear({ id: 'b', cliente: { nome: 'João Souza' } })
    montar()

    await screen.findByText('João Souza')
    await user.type(screen.getByRole('searchbox', { name: 'Buscar por cliente' }), 'João')

    expect(screen.getByText('João Souza')).toBeInTheDocument()
    expect(screen.queryByText('Maria Silva')).not.toBeInTheDocument()
  })

  it('avisa quando a busca não encontra nada', async () => {
    const user = userEvent.setup()
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await screen.findByText('Maria Silva')
    await user.type(screen.getByRole('searchbox', { name: 'Buscar por cliente' }), 'zzz')

    expect(screen.getByText(/Nenhum resultado para "zzz"/)).toBeInTheDocument()
  })
})

describe('History — status do orçamento', () => {
  // Decisão PAMP-267 #4: sem "Rascunho"; recém-criado já nasce Válido.
  it('marca como Válido um orçamento recém-criado', async () => {
    semear({ criadoEm: new Date().toISOString() })

    montar()

    expect(await screen.findByText('Válido')).toBeInTheDocument()
    expect(screen.queryByText('Rascunho')).not.toBeInTheDocument()
  })

  it('marca como Válido um orçamento dentro da validade', async () => {
    const duasHorasAtras = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
    semear({ criadoEm: duasHorasAtras })

    montar()

    expect(await screen.findByText('Válido')).toBeInTheDocument()
  })

  it('marca como Expirado um orçamento fora da validade', async () => {
    const tresDiasAtras = new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString()
    semear({ criadoEm: tresDiasAtras })

    montar()

    expect(await screen.findByText('Expirado')).toBeInTheDocument()
  })
})

describe('History — ações', () => {
  it('abre o orçamento no Preview', async () => {
    const user = userEvent.setup()
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await user.click(
      await screen.findByRole('button', { name: 'Abrir orçamento de Maria Silva' }),
    )

    await waitFor(() => expect(screen.getByTestId('rota')).toHaveTextContent('/rodizio/preview'))
  })

  it('duplica o orçamento com sufixo "(cópia)"', async () => {
    const user = userEvent.setup()
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await user.click(
      await screen.findByRole('button', { name: 'Duplicar orçamento de Maria Silva' }),
    )

    expect(await screen.findByText('Maria Silva (cópia)')).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: '2 orçamentos salvos' }),
    ).toBeInTheDocument()
  })

  it('exclui o orçamento após confirmação', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await user.click(
      await screen.findByRole('button', { name: 'Excluir orçamento de Maria Silva' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Histórico vazio' }),
    ).toBeInTheDocument()
  })

  it('mantém o orçamento quando a exclusão é cancelada', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await user.click(
      await screen.findByRole('button', { name: 'Excluir orçamento de Maria Silva' }),
    )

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
      await screen.findByRole('button', { name: 'Reenviar para Maria Silva no WhatsApp' }),
    )

    expect(abrir).toHaveBeenCalledTimes(1)
    const url = new URL(String(abrir.mock.calls[0]?.[0]))
    expect(url.origin + url.pathname).toBe('https://wa.me/')
    expect(url.searchParams.get('phone')).toBe('5585999998888')
    expect(url.searchParams.get('text')).toContain('Maria Silva')
  })

  // PAMP-334: o total do reenvio é o à vista; o rótulo precisa dizer isso.
  it('rotula o total do reenvio como à vista, sem "a partir de" solto', async () => {
    const user = userEvent.setup()
    const abrir = vi.spyOn(window, 'open').mockReturnValue(null)
    const orcamento = semear({
      cliente: { nome: 'Maria Silva', whatsapp: '(85) 99999-8888' },
    })
    montar()

    await user.click(
      await screen.findByRole('button', { name: 'Reenviar para Maria Silva no WhatsApp' }),
    )

    const url = new URL(String(abrir.mock.calls[0]?.[0]))
    const texto = url.searchParams.get('text') ?? ''
    const avista = totaisDe(orcamento).livreSemBebida.totalAvista
    expect(texto).toContain(`total à vista a partir de ${formatBRL(avista)}`)
    expect(texto).not.toMatch(/total a partir de/)
  })

  // PAMP-305: a condição do WhatsApp deixou de exibir o percentual do desconto.
  it('não exibe o percentual de desconto à vista no Pix', async () => {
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
      { route: '/history' },
    )

    await user.click(
      await screen.findByRole('button', { name: 'Reenviar para Maria Silva no WhatsApp' }),
    )

    const url = new URL(String(abrir.mock.calls[0]?.[0]))
    const texto = url.searchParams.get('text') ?? ''
    expect(texto).toContain('à vista no Pix')
    expect(texto).not.toMatch(/% de desconto/)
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
      await screen.findByRole('button', { name: 'Reenviar para Maria Silva no WhatsApp' }),
    )

    const url = new URL(String(abrir.mock.calls[0]?.[0]))
    const texto = url.searchParams.get('text') ?? ''
    expect(texto).toContain('à vista no Pix')
    expect(texto).not.toMatch(/% de desconto/)
    expect(texto).not.toMatch(/de\s+\d{1,2} de \w+ de \d{4}/)
  })

  it('rola a lista até o orçamento pelo botão "Abrir" do item', async () => {
    const user = userEvent.setup()
    semear({ cliente: { nome: 'Maria Silva' } })
    montar()

    await user.click(await screen.findByRole('button', { name: 'Abrir' }))

    await waitFor(() => expect(screen.getByTestId('rota')).toHaveTextContent('/rodizio/preview'))
  })
})

describe('History — falhas de rede', () => {
  it('mostra um alerta quando a listagem falha', async () => {
    definirFalhaFake('leitura')
    montar()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Não foi possível carregar o histórico/,
    )
  })

  it('mostra um alerta quando duplicar falha', async () => {
    const user = userEvent.setup()
    semear({ cliente: { nome: 'Maria Silva' } })
    definirFalhaFake('escrita')
    montar()

    await user.click(
      await screen.findByRole('button', { name: 'Duplicar orçamento de Maria Silva' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Não foi possível concluir a ação/,
    )
    expect(screen.getByText('Maria Silva')).toBeInTheDocument()
  })

  it('mostra um alerta quando excluir falha', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    semear({ cliente: { nome: 'Maria Silva' } })
    definirFalhaFake('escrita')
    montar()

    await user.click(
      await screen.findByRole('button', { name: 'Excluir orçamento de Maria Silva' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Não foi possível concluir a ação/,
    )
    expect(screen.getByText('Maria Silva')).toBeInTheDocument()
  })
})
