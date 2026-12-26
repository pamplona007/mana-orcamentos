import { describe, expect, it } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { SettingsIlha } from '@/components/SettingsIlha'
import { obterConfig } from '@/services/config'
import { renderWithProviders } from '../../helpers'

// Os três campos da bebida livre descrevem a regra que o motor cobra: valor fixo
// até o limite de convidados e um valor por convidado acima dele.
describe('SettingsIlha — bebida livre', () => {
  it('rotula cada campo da bebida livre pelo papel que ele tem na regra', () => {
    renderWithProviders(<SettingsIlha />, { route: '/settings' })

    expect(
      screen.getByLabelText('Bebida livre — valor até o limite de convidados (R$)'),
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText('Bebida livre — convidados incluídos no valor'),
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText('Bebida livre — cada convidado a mais (R$)'),
    ).toBeInTheDocument()
  })

  it('não mantém os rótulos antigos, que não dizem o que o campo faz', () => {
    renderWithProviders(<SettingsIlha />, { route: '/settings' })

    expect(screen.queryByLabelText('Bebida livre — por convidado (R$)')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Bebida livre — mínimo (R$)')).not.toBeInTheDocument()
    expect(
      screen.queryByLabelText('Bebida livre — mínimo de convidados'),
    ).not.toBeInTheDocument()
  })
})

describe('SettingsIlha — valor padrão do deslocamento', () => {
  it('salva o valor que o orçamento da Ilha sugere ao ativar o deslocamento', async () => {
    renderWithProviders(<SettingsIlha />, { route: '/settings' })

    fireEvent.change(screen.getByLabelText('Valor padrão do deslocamento (R$)'), {
      target: { value: '90' },
    })

    await waitFor(() => expect(obterConfig().pdf.ilha.deslocamentoPadrao.valor).toBe(90))
  })
})
