import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { SettingsIlha } from '@/components/SettingsIlha'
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
