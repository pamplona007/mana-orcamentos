import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router-dom'
vi.mock('@/services/firestoreOrcamentos', async () => {
  const { fakeOrcamentosService } = await import('../../helpers/fakeOrcamentos')
  return { orcamentosService: fakeOrcamentosService }
})

import { History } from '@/pages/History'
import { calcularTotais } from '@/utils/calculo'
import { calcularTotaisIlha } from '@/utils/calculoIlha'
import { formatBRL } from '@/utils/money'
import type { OrcamentoSalvoIlha, OrcamentoSalvoRodizio } from '@/services/orcamentos'
import { makeConfig, makeIlhaState, makeOrcamento, makeState, renderWithProviders } from '../../helpers'
import { resetFakeOrcamentos, semearFake } from '../../helpers/fakeOrcamentos'

function RotaAtual() {
  const { pathname } = useLocation()
  return <p data-testid="rota">{pathname}</p>
}

function semearRodizio(nome: string, id: string): OrcamentoSalvoRodizio {
  const orcamento = makeOrcamento({ id, cliente: { nome } })
  const state = makeState({
    convidados: orcamento.convidados,
    desconto: orcamento.desconto,
    deslocamento: orcamento.deslocamento,
    pagamento: orcamento.pagamento,
  })
  const doc: OrcamentoSalvoRodizio = {
    ...orcamento,
    totais: {
      premium: calcularTotais('premium', state),
      livreBebida: calcularTotais('livre-bebida', state),
      livreSemBebida: calcularTotais('livre-sem-bebida', state),
      unidade: calcularTotais('unidade', state),
    },
  }
  semearFake(doc)
  return doc
}

function semearIlha(nome: string, id: string): OrcamentoSalvoIlha {
  const config = makeConfig()
  const state = makeIlhaState({
    cliente: { nome },
    ilha: { itens: { pizza: 2 }, deslocamento: { ativo: true, valor: 60 } },
  })
  const doc: OrcamentoSalvoIlha = {
    id,
    criadoEm: state.criadoEm,
    tipo: 'ilha',
    cliente: state.cliente,
    evento: state.evento,
    pagamento: state.pagamento,
    desconto: state.desconto,
    ilha: state.ilha,
    totais: calcularTotaisIlha(state.ilha, state.desconto, { precos: config.pdf.ilha }),
  }
  semearFake(doc)
  return doc
}

function montar(tipo?: 'rodizio' | 'ilha') {
  return renderWithProviders(
    <>
      <History tipo={tipo} />
      <RotaAtual />
    </>,
    { route: '/orcamentos' },
  )
}

beforeEach(() => {
  resetFakeOrcamentos()
})

describe('History — filtro por tipo', () => {
  it('mostra o tipo de cada orçamento na lista global', async () => {
    semearRodizio('Carlos Rodizio', 'r1')
    semearIlha('Ana Ilha', 'i1')
    montar()

    expect(await screen.findByText('Ana Ilha')).toBeInTheDocument()
    expect(screen.getByText('Carlos Rodizio')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ilha de pizzas' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('filtra a lista global para a Ilha de pizzas', async () => {
    const user = userEvent.setup()
    semearRodizio('Carlos Rodizio', 'r1')
    semearIlha('Ana Ilha', 'i1')
    montar()

    await screen.findByText('Ana Ilha')
    await user.click(screen.getByRole('button', { name: 'Ilha de pizzas' }))

    expect(screen.getByRole('heading', { name: '1 orçamento salvo' })).toBeInTheDocument()
    expect(screen.getByText('Ana Ilha')).toBeInTheDocument()
    expect(screen.queryByText('Carlos Rodizio')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ilha de pizzas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('restringe a lista quando a página recebe o tipo', async () => {
    semearRodizio('Carlos Rodizio', 'r1')
    semearIlha('Ana Ilha', 'i1')
    montar('ilha')

    expect(await screen.findByText('Ana Ilha')).toBeInTheDocument()
    expect(screen.queryByText('Carlos Rodizio')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('group', { name: 'Filtrar por tipo de orçamento' }),
    ).not.toBeInTheDocument()
  })

  it('abre um orçamento da Ilha no preview da Ilha', async () => {
    const user = userEvent.setup()
    semearIlha('Ana Ilha', 'i1')
    montar('ilha')

    await user.click(await screen.findByRole('button', { name: 'Abrir orçamento de Ana Ilha' }))

    await waitFor(() => expect(screen.getByTestId('rota')).toHaveTextContent('/ilha/preview'))
  })

  it('abre um orçamento de rodízio no preview do rodízio', async () => {
    const user = userEvent.setup()
    semearRodizio('Carlos Rodizio', 'r1')
    montar()

    await user.click(
      await screen.findByRole('button', { name: 'Abrir orçamento de Carlos Rodizio' }),
    )

    await waitFor(() => expect(screen.getByTestId('rota')).toHaveTextContent('/rodizio/preview'))
  })
})

describe('History — reenvio pelo WhatsApp da Ilha', () => {
  it('rotula o total do reenvio da Ilha como à vista', async () => {
    const user = userEvent.setup()
    const abrir = vi.spyOn(window, 'open').mockReturnValue(null)
    const orcamento = semearIlha('Ana Ilha', 'i1')
    montar('ilha')

    await user.click(
      await screen.findByRole('button', { name: 'Reenviar para Ana Ilha no WhatsApp' }),
    )

    const url = new URL(String(abrir.mock.calls[0]?.[0]))
    const texto = url.searchParams.get('text') ?? ''
    expect(texto).toContain(`total à vista a partir de ${formatBRL(orcamento.totais.totalAvista)}`)
    expect(texto).not.toMatch(/total a partir de/)
  })
})
