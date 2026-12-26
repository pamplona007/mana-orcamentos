import { describe, expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Ilha } from '@/pages/Ilha'
import { formatBRL } from '@/utils/money'
import { renderWithProviders } from '../../helpers'

function montar() {
  return renderWithProviders(<Ilha />)
}

describe('Ilha de pizzas — editor', () => {
  it('renderiza as seções de montagem item a item', () => {
    montar()

    expect(screen.getByRole('heading', { name: 'Itens do orçamento' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bebidas avulsas e equipe' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Pacotes extras' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Deslocamento' })).toBeInTheDocument()
  })

  it('mostra na bebida livre o valor de R$ 300,00, como no PDF, e não o preço por convidado', () => {
    montar()

    expect(screen.getByText('R$ 300,00')).toBeInTheDocument()
    expect(screen.queryByText(/R\$ 8,00 \/ convidado/)).not.toBeInTheDocument()
  })

  it('soma o total conforme a quantidade de pizzas', async () => {
    const user = userEvent.setup()
    montar()

    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/0,00/)
    await user.click(screen.getByRole('button', { name: 'Aumentar Pizza' }))
    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/35,00/)
    await user.click(screen.getByRole('button', { name: 'Aumentar Pizza' }))
    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/70,00/)
  })

  it('ativa o deslocamento com o valor padrão da config e recalcula o total', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(screen.getByRole('button', { name: 'Aumentar Pizza' }))
    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/35,00/)

    await user.click(screen.getByRole('button', { name: /^Deslocamento/ }))
    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/95,00/)
  })

  it('permite alterar o valor do deslocamento quando ele está ativo', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(screen.getByRole('button', { name: 'Aumentar Pizza' }))
    await user.click(screen.getByRole('button', { name: /^Deslocamento/ }))

    const valor = screen.getByLabelText('Valor do deslocamento (R$)')
    await user.clear(valor)
    await user.type(valor, '85')
    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/120,00/)

    await user.click(screen.getByRole('button', { name: /^Deslocamento/ }))
    expect(screen.queryByLabelText('Valor do deslocamento (R$)')).not.toBeInTheDocument()
    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/35,00/)
  })

  it('ao ligar de novo, usa o valor padrão atual da config e não o último valor digitado', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Ilha />, {
      config: { pdf: { ilha: { deslocamentoPadrao: { valor: 90 } } } },
    })

    await user.click(screen.getByRole('button', { name: 'Aumentar Pizza' }))
    await user.click(screen.getByRole('button', { name: /^Deslocamento/ }))
    const valor = screen.getByLabelText('Valor do deslocamento (R$)')
    await user.clear(valor)
    await user.type(valor, '85')
    await user.click(screen.getByRole('button', { name: /^Deslocamento/ }))
    await user.click(screen.getByRole('button', { name: /^Deslocamento/ }))

    expect(screen.getByLabelText('Valor do deslocamento (R$)')).toHaveValue(90)
    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/125,00/)
  })

  it('não tem mais a escolha de região de deslocamento', () => {
    montar()

    expect(screen.queryByLabelText('Região de deslocamento')).not.toBeInTheDocument()
  })

  it('mostra os pacotes extras com imagem e soma o preço fechado', async () => {
    const user = userEvent.setup()
    montar()

    expect(screen.getByAltText('Pacote Lanchinhos Maná')).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Aumentar Quantidade de pacotes Lanchinhos Maná' }),
    )
    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/900,00/)
  })

  it('aplica o desconto manual sobre o total', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(screen.getByRole('button', { name: 'Aumentar Pizza' }))
    await user.selectOptions(screen.getByLabelText('Tipo'), 'percentual')
    await user.type(screen.getByLabelText('Percentual'), '10')

    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/31,50/)
  })
})


describe('Ilha de pizzas — campos básicos e desconto', () => {
  it('preenche cliente, evento, observações e a data do orçamento', () => {
    montar()

    fireEvent.change(screen.getByLabelText('Nome do cliente'), { target: { value: 'Ana Ilha' } })
    fireEvent.change(screen.getByLabelText('WhatsApp'), { target: { value: '(85) 98888-7777' } })
    fireEvent.change(screen.getByLabelText('Data do evento'), { target: { value: '2026-12-20' } })
    fireEvent.change(screen.getByLabelText('Cidade e bairro'), {
      target: { value: 'Fortaleza, Aldeota' },
    })
    fireEvent.change(screen.getByLabelText('Observações'), {
      target: { value: '2 vegetarianos' },
    })
    fireEvent.change(screen.getByLabelText('Data do orçamento'), {
      target: { value: '2027-01-15' },
    })

    expect(screen.getByLabelText('Nome do cliente')).toHaveValue('Ana Ilha')
    expect(screen.getByLabelText('WhatsApp')).toHaveValue('(85) 98888-7777')
    expect(screen.getByLabelText('Data do evento')).toHaveValue('2026-12-20')
    expect(screen.getByLabelText('Cidade e bairro')).toHaveValue('Fortaleza, Aldeota')
    expect(screen.getByLabelText('Observações')).toHaveValue('2 vegetarianos')
    expect(screen.getByLabelText('Data do orçamento')).toHaveValue('2027-01-15')
  })

  it('aplica desconto percentual e absoluto sobre o total', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(screen.getByRole('button', { name: 'Aumentar Pizza' }))
    await user.selectOptions(screen.getByLabelText('Tipo'), 'percentual')
    fireEvent.change(screen.getByLabelText('Percentual'), { target: { value: '10' } })
    expect(screen.getByText(/Desconto aplicado/)).toBeInTheDocument()
    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/31,50/)

    await user.selectOptions(screen.getByLabelText('Tipo'), 'absoluto')
    fireEvent.change(screen.getByLabelText('Valor em R$'), { target: { value: '5' } })
    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/30,00/)

    await user.selectOptions(screen.getByLabelText('Tipo'), 'nenhum')
    expect(screen.queryByText(/Desconto aplicado/)).not.toBeInTheDocument()
    expect(screen.getByTestId('ilha-total')).toHaveTextContent(/35,00/)
  })
})

describe('Ilha de pizzas — WhatsApp com valor à vista', () => {
  it('rotula o total da mensagem como à vista', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(screen.getByRole('button', { name: 'Aumentar Pizza' }))
    const link = screen.getByRole('link', { name: /Enviar no WhatsApp/ })
    const texto = new URL(link.getAttribute('href') ?? '').searchParams.get('text') ?? ''

    expect(texto).toContain(`total à vista a partir de ${formatBRL(35)}`)
    expect(texto).not.toMatch(/total a partir de/)
  })
})
