import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { EditorDeslocamento } from '@/components/EditorDeslocamento'
import { renderWithProviders } from '../../helpers'

describe('EditorDeslocamento', () => {
  it('mostra o texto padrão com o limite de 25 km', () => {
    renderWithProviders(<EditorDeslocamento />)

    expect(
      screen.getByText('Para eventos acima de 25 km do centro de Fortaleza'),
    ).toBeInTheDocument()
  })

  it('deriva o texto do limite de deslocamento configurado', () => {
    renderWithProviders(<EditorDeslocamento />, {
      config: { pdf: { adicionais: { limiteKmDeslocamento: 40 } } },
    })

    expect(
      screen.getByText('Para eventos acima de 40 km do centro de Fortaleza'),
    ).toBeInTheDocument()
  })
})
