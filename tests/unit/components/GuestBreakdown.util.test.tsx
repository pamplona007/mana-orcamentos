import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { GuestBreakdown } from '@/components/GuestBreakdown'

// Regressão (PAMP-232 #18): o componente precisa delegar o cálculo de pizzas
// ao utilitário único, em vez de repetir Math.ceil inline. Mockar o utilitário
// com um valor distinto prova quem calcula o número exibido.
vi.mock('@/utils/calculo', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/utils/calculo')>()
  return {
    ...real,
    calcularPizzasSugeridas: vi.fn(() => 99),
  }
})

describe('GuestBreakdown — fonte única do cálculo', () => {
  it('usa calcularPizzasSugeridas para a sugestão de pizzas', () => {
    render(
      <GuestBreakdown
        value={{ adultos: 25, criancas0a4: 0, criancas5a9: 0 }}
        onChange={() => {}}
      />,
    )

    expect(screen.getByText(/~99 pizzas se for por unidade/)).toBeInTheDocument()
  })
})
