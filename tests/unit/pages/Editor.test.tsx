import { describe, expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Editor } from '@/pages/Editor'
import { renderWithProviders } from '../../helpers'

function montar() {
  return renderWithProviders(<Editor />)
}

describe('Editor', () => {
  it('renderiza as quatro seções do orçamento', () => {
    montar()

    expect(screen.getByRole('heading', { name: 'Cliente e evento' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Convidados' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Deslocamento' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Desconto' })).toBeInTheDocument()
  })

  it('preenche cliente e WhatsApp', async () => {
    const user = userEvent.setup()
    montar()

    const nome = screen.getByLabelText('Nome do cliente')
    const whatsapp = screen.getByLabelText('WhatsApp')

    await user.type(nome, 'Maria Silva')
    await user.type(whatsapp, '(85) 99999-9999')

    expect(nome).toHaveValue('Maria Silva')
    expect(whatsapp).toHaveValue('(85) 99999-9999')
  })

  it('preenche data do evento e cidade/bairro', () => {
    montar()

    const data = screen.getByLabelText('Data do evento')
    fireEvent.change(data, { target: { value: '2026-11-15' } })
    expect(data).toHaveValue('2026-11-15')

    const local = screen.getByLabelText('Cidade e bairro')
    fireEvent.change(local, { target: { value: 'Fortaleza, Aldeota' } })
    expect(local).toHaveValue('Fortaleza, Aldeota')
  })

  it('o input de data recusa valor fora do padrão ISO sem corromper o estado', () => {
    montar()

    const data = screen.getByLabelText('Data do evento')
    fireEvent.change(data, { target: { value: '15/11/2026' } })

    // O controle nativo sanitiza para vazio; nada inválido chega ao estado.
    expect(data).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('barra valores inválidos: percentual acima de 100 é limitado pela validação Zod', async () => {
    const user = userEvent.setup()
    montar()

    await user.selectOptions(screen.getByLabelText('Tipo'), 'Percentual (%)')
    fireEvent.change(screen.getByLabelText('Percentual'), { target: { value: '150' } })

    // descontoSchema transforma para a faixa 0–100 antes de gravar no estado.
    expect(screen.getByText('Desconto aplicado')).toBeInTheDocument()
    expect(screen.getByText('100%')).toBeInTheDocument()
  })

  it('soma os convidados e mostra o total de adultos equivalentes', async () => {
    const user = userEvent.setup()
    montar()

    expect(screen.getByTestId('total-equivalentes')).toHaveTextContent('25')

    await user.click(screen.getByRole('button', { name: 'Aumentar adultos' }))
    expect(screen.getByTestId('total-equivalentes')).toHaveTextContent('26')

    await user.click(
      screen.getByRole('button', { name: 'Aumentar crianças de 5 a 9 anos' }),
    )
    expect(screen.getByTestId('total-equivalentes')).toHaveTextContent('26.5')
  })

  it('crianças de 0 a 4 não entram no total', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(
      screen.getByRole('button', { name: 'Aumentar crianças de 0 a 4 anos' }),
    )

    expect(screen.getByTestId('total-equivalentes')).toHaveTextContent('25')
    expect(screen.getByText(/1 criança\(s\) 0-4 grátis/)).toBeInTheDocument()
  })

  it('atualiza a sugestão de pizzas conforme os convidados mudam', async () => {
    const user = userEvent.setup()
    montar()

    expect(screen.getByText(/~15 pizzas se for por unidade/)).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Aumentar crianças de 5 a 9 anos' }),
    )
    // 25,5 × 0,6 = 15,3 → 16
    expect(screen.getByText(/~16 pizzas se for por unidade/)).toBeInTheDocument()
  })

  // Regressão (PAMP-232 #19 / PAMP-266 #4): o rótulo do toggle deve refletir
  // o valor configurado em config.editor.deslocamentoPadrao.valor.
  it('usa o valor do deslocamento configurado no rótulo', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Editor />, {
      config: { editor: { deslocamentoPadrao: { ativo: false, valor: 220 } } },
    })

    const toggle = screen.getByRole('button', {
      name: /Deslocamento \(~R\$\s*220,00\)/,
    })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')

    const valor = screen.getByLabelText('Valor do deslocamento (R$)')
    expect(valor).toHaveValue(220)

    fireEvent.change(valor, { target: { value: '250' } })
    expect(valor).toHaveValue(250)
  })

  it('aplica desconto percentual', async () => {
    const user = userEvent.setup()
    montar()

    const tipo = screen.getByLabelText('Tipo')
    await user.selectOptions(tipo, 'Percentual (%)')

    const valor = screen.getByLabelText('Percentual')
    fireEvent.change(valor, { target: { value: '10' } })

    expect(screen.getByText('Desconto aplicado')).toBeInTheDocument()
    expect(screen.getByText('10%')).toBeInTheDocument()
  })

  it('aplica desconto em valor absoluto', async () => {
    const user = userEvent.setup()
    montar()

    const tipo = screen.getByLabelText('Tipo')
    await user.selectOptions(tipo, 'Valor absoluto (R$)')

    const valor = screen.getByLabelText('Valor em R$')
    fireEvent.change(valor, { target: { value: '250' } })

    expect(screen.getByText('Desconto aplicado')).toBeInTheDocument()
    expect(screen.getByText('R$ 250,00')).toBeInTheDocument()
  })

  it('remove o desconto ao voltar para "Sem desconto"', async () => {
    const user = userEvent.setup()
    montar()

    await user.selectOptions(screen.getByLabelText('Tipo'), 'Percentual (%)')
    fireEvent.change(screen.getByLabelText('Percentual'), { target: { value: '10' } })
    expect(screen.getByText('Desconto aplicado')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Tipo'), 'Sem desconto')
    expect(screen.queryByText('Desconto aplicado')).not.toBeInTheDocument()
  })

  // Decisão PAMP-267 #3: não haverá painel de total ao vivo no Editor. A
  // promessa foi removida do PRODUCT.md; os totais dos 4 planos continuam
  // disponíveis apenas no Preview/PDF. Este teste trava o comportamento
  // esperado (Editor sem totais), não mais um defeito.
  it('não exibe os totais dos planos no Editor; eles ficam no Preview/PDF', () => {
    montar()

    expect(screen.queryByText('Premium')).not.toBeInTheDocument()
    expect(screen.queryByText('Rodízio Livre')).not.toBeInTheDocument()
    expect(screen.queryByText('Pizzas por unidade')).not.toBeInTheDocument()
  })
})

describe('Editor — data do orçamento', () => {
  // Decisão PAMP-267 #5: a data do orçamento é editável para renovar a validade.
  it('permite editar a data-base do orçamento', () => {
    montar()

    const data = screen.getByLabelText('Data do orçamento')
    fireEvent.change(data, { target: { value: '2027-01-15' } })

    expect(data).toHaveValue('2027-01-15')
  })
})
