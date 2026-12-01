import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GuestBreakdown } from '@/components/GuestBreakdown'
import type { Convidado } from '@/types/orcamento'

function montar(value: Convidado) {
  const onChange = vi.fn()
  render(<GuestBreakdown value={value} onChange={onChange} />)
  return { onChange }
}

describe('GuestBreakdown', () => {
  it('exibe o total de adultos equivalentes', () => {
    montar({ adultos: 10, criancas0a4: 0, criancas5a9: 0 })

    expect(screen.getByText('Total de adultos equivalentes')).toBeInTheDocument()
    expect(screen.getByTestId('total-equivalentes')).toHaveTextContent('10')
  })

  it('conta criança 5–9 como meia entrada no total', () => {
    montar({ adultos: 10, criancas0a4: 0, criancas5a9: 3 })

    expect(screen.getByTestId('total-equivalentes')).toHaveTextContent('11.5')
  })

  // Defeito registrado (PAMP-232, item 18 / PAMP-266, item 6): o componente
  // repete Math.ceil(total * 0.6) em vez de chamar calcularPizzasSugeridas.
  // O valor é o mesmo hoje, então este teste só trava o resultado visível — a
  // duplicação em si não é observável por teste de comportamento.
  it('mostra a sugestão de "N pizzas" no plano por unidade', () => {
    montar({ adultos: 25, criancas0a4: 0, criancas5a9: 0 })

    // 25 adultos × 0,6 pizzas por pessoa = 15 pizzas (arredonda para cima)
    expect(screen.getByText(/~15 pizzas se for por unidade/)).toBeInTheDocument()
  })

  it('arredonda a sugestão de pizzas para cima', () => {
    montar({ adultos: 11, criancas0a4: 0, criancas5a9: 0 })

    // 11 × 0,6 = 6,6 → 7 pizzas
    expect(screen.getByText(/~7 pizzas se for por unidade/)).toBeInTheDocument()
  })

  it('mostra o texto condicional de crianças 0–4 quando há alguma', () => {
    montar({ adultos: 10, criancas0a4: 2, criancas5a9: 0 })

    expect(screen.getByText(/2 criança\(s\) 0-4 grátis/)).toBeInTheDocument()
    expect(screen.queryByText(/criança\(s\) 5-9 como meia/)).not.toBeInTheDocument()
  })

  it('mostra o texto condicional de crianças 5–9 quando há alguma', () => {
    montar({ adultos: 10, criancas0a4: 0, criancas5a9: 4 })

    expect(screen.getByText(/4 criança\(s\) 5-9 como meia/)).toBeInTheDocument()
    expect(screen.queryByText(/criança\(s\) 0-4 grátis/)).not.toBeInTheDocument()
  })

  it('não mostra textos de crianças quando ambas são zero', () => {
    montar({ adultos: 10, criancas0a4: 0, criancas5a9: 0 })

    expect(screen.queryByText(/0-4 grátis/)).not.toBeInTheDocument()
    expect(screen.queryByText(/5-9 como meia/)).not.toBeInTheDocument()
  })

  it('explica a regra de cada faixa etária', () => {
    montar({ adultos: 10, criancas0a4: 0, criancas5a9: 0 })

    expect(screen.getByText('10+ anos contam como adulto')).toBeInTheDocument()
    expect(screen.getByText('Não contam no total')).toBeInTheDocument()
    expect(
      screen.getByText('Contam como meia entrada. Confirme com o cliente.'),
    ).toBeInTheDocument()
  })

  it('liga o stepper de adultos ao onChange preservando as crianças', async () => {
    const user = userEvent.setup()
    const { onChange } = montar({ adultos: 10, criancas0a4: 1, criancas5a9: 2 })

    await user.click(screen.getByRole('button', { name: 'Aumentar adultos' }))

    expect(onChange).toHaveBeenCalledWith({ adultos: 11, criancas0a4: 1, criancas5a9: 2 })
  })

  it('liga o stepper de crianças 0–4 ao onChange', async () => {
    const user = userEvent.setup()
    const { onChange } = montar({ adultos: 10, criancas0a4: 1, criancas5a9: 2 })

    await user.click(
      screen.getByRole('button', { name: 'Aumentar crianças de 0 a 4 anos' }),
    )

    expect(onChange).toHaveBeenCalledWith({ adultos: 10, criancas0a4: 2, criancas5a9: 2 })
  })

  it('liga o stepper de crianças 5–9 ao onChange', async () => {
    const user = userEvent.setup()
    const { onChange } = montar({ adultos: 10, criancas0a4: 1, criancas5a9: 2 })

    await user.click(
      screen.getByRole('button', { name: 'Aumentar crianças de 5 a 9 anos' }),
    )

    expect(onChange).toHaveBeenCalledWith({ adultos: 10, criancas0a4: 1, criancas5a9: 3 })
  })
})
