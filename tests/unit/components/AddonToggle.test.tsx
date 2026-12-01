import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddonToggle } from '@/components/AddonToggle'

function montar(overrides: Partial<Parameters<typeof AddonToggle>[0]> = {}) {
  const onChange = vi.fn()
  const props = {
    label: 'Deslocamento',
    valor: 150,
    checked: false,
    onChange,
    ...overrides,
  }
  render(<AddonToggle {...props} />)
  return { onChange }
}

describe('AddonToggle', () => {
  it('formata valor numérico como BRL no rótulo e no preço exibido', () => {
    montar({ valor: 350 })

    // formatBRL usa espaço não separável entre "R$" e o número.
    const botao = screen.getByRole('button', { name: /Deslocamento \(R\$\s?350,00\)/ })
    expect(botao).toHaveAttribute('aria-pressed', 'false')
    expect(botao).toHaveTextContent('+ R$ 350,00')
  })

  it('usa valor string literal sem formatar (ex.: faixa aproximada)', () => {
    montar({ valor: '~R$ 150,00' })

    const botao = screen.getByRole('button', { name: 'Deslocamento (~R$ 150,00)' })
    expect(botao).toHaveTextContent('+ ~R$ 150,00')
  })

  it('reflete aria-pressed e compõe o aria-label quando ativado', () => {
    montar({ valor: 150, checked: true })

    const botao = screen.getByRole('button', {
      name: /Deslocamento \(R\$\s?150,00\), ativado/,
    })
    expect(botao).toHaveAttribute('aria-pressed', 'true')
  })

  it('envia o inverso do estado ao clicar (toggle)', async () => {
    const user = userEvent.setup()
    const { onChange } = montar({ checked: false })

    await user.click(screen.getByRole('button', { name: /Deslocamento/ }))
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('envia false ao clicar quando já estava ativado', async () => {
    const user = userEvent.setup()
    const { onChange } = montar({ checked: true })

    await user.click(screen.getByRole('button', { name: /Deslocamento/ }))
    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('renderiza a descrição quando informada', () => {
    montar({ descricao: 'Para eventos acima de 25 km' })
    expect(screen.getByText('Para eventos acima de 25 km')).toBeInTheDocument()
  })
})
