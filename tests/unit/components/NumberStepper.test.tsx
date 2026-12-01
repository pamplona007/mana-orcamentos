import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NumberStepper } from '@/components/NumberStepper'

function montar(overrides: Partial<Parameters<typeof NumberStepper>[0]> = {}) {
  const onChange = vi.fn()
  const props = {
    value: 5,
    onChange,
    ariaLabel: 'adultos',
    ...overrides,
  }
  render(<NumberStepper {...props} />)
  return { onChange }
}

describe('NumberStepper', () => {
  it('expõe o grupo acessível, o valor e a região aria-live', () => {
    montar({ value: 7 })

    const grupo = screen.getByRole('group', { name: 'adultos' })
    expect(grupo).toBeInTheDocument()
    // A região aria-live fica no valor, não no grupo, para o leitor de tela
    // anunciar cada mudança do número.
    expect(screen.getByText('7')).toHaveAttribute('aria-live', 'polite')
  })

  it('dá rótulos acessíveis aos botões', () => {
    montar({ ariaLabel: 'crianças de 5 a 9 anos' })

    expect(
      screen.getByRole('button', { name: 'Diminuir crianças de 5 a 9 anos' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Aumentar crianças de 5 a 9 anos' }),
    ).toBeInTheDocument()
  })

  it('incrementa e decrementa em um passo padrão', async () => {
    const user = userEvent.setup()
    const { onChange } = montar({ value: 5 })

    await user.click(screen.getByRole('button', { name: 'Aumentar adultos' }))
    expect(onChange).toHaveBeenLastCalledWith(6)

    await user.click(screen.getByRole('button', { name: 'Diminuir adultos' }))
    expect(onChange).toHaveBeenLastCalledWith(4)
  })

  it('respeita o step maior que 1', async () => {
    const user = userEvent.setup()
    const { onChange } = montar({ value: 4, step: 3 })

    await user.click(screen.getByRole('button', { name: 'Aumentar adultos' }))
    expect(onChange).toHaveBeenLastCalledWith(7)

    await user.click(screen.getByRole('button', { name: 'Diminuir adultos' }))
    expect(onChange).toHaveBeenLastCalledWith(1)
  })

  it('clampa no mínimo: decrementar não passa de min', async () => {
    const user = userEvent.setup()
    const { onChange } = montar({ value: 2, min: 0, step: 5 })

    await user.click(screen.getByRole('button', { name: 'Diminuir adultos' }))
    expect(onChange).toHaveBeenLastCalledWith(0)
  })

  it('clampa no máximo: incrementar não passa de max', async () => {
    const user = userEvent.setup()
    const { onChange } = montar({ value: 9, max: 10, step: 5 })

    await user.click(screen.getByRole('button', { name: 'Aumentar adultos' }))
    expect(onChange).toHaveBeenLastCalledWith(10)
  })

  it('desabilita o decremento no mínimo', () => {
    montar({ value: 0, min: 0 })
    expect(screen.getByRole('button', { name: 'Diminuir adultos' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Aumentar adultos' })).toBeEnabled()
  })

  it('desabilita o incremento no máximo', () => {
    montar({ value: 10, max: 10 })
    expect(screen.getByRole('button', { name: 'Aumentar adultos' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Diminuir adultos' })).toBeEnabled()
  })

  it('com disabled, os dois botões ficam inativos e não disparam onChange', async () => {
    const user = userEvent.setup()
    const { onChange } = montar({ value: 5, disabled: true })

    const menos = screen.getByRole('button', { name: 'Diminuir adultos' })
    const mais = screen.getByRole('button', { name: 'Aumentar adultos' })
    expect(menos).toBeDisabled()
    expect(mais).toBeDisabled()

    await user.click(menos)
    await user.click(mais)
    expect(onChange).not.toHaveBeenCalled()
  })
})
