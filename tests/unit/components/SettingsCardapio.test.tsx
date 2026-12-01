import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { SettingsCardapio } from '@/components/SettingsCardapio'
import { SABORES_DOCES, SABORES_SALGADOS } from '@/services/cardapio'
import settingsCardapioSource from '@/components/SettingsCardapio/index.tsx?raw'
import { renderWithProviders } from '../../helpers'

describe('SettingsCardapio — placeholders', () => {
  // Decisão PAMP-277 #8: os placeholders derivam das listas canônicas, não de
  // números escritos à mão.
  it('deriva o placeholder dos salgados do tamanho da lista canônica', () => {
    renderWithProviders(<SettingsCardapio />, { route: '/settings' })

    expect(
      screen.getByPlaceholderText(
        `Um por linha. Vazio = lista padrão (${SABORES_SALGADOS.length} sabores).`,
      ),
    ).toBeInTheDocument()
  })

  it('deriva o placeholder dos doces do tamanho da lista canônica', () => {
    renderWithProviders(<SettingsCardapio />, { route: '/settings' })

    expect(
      screen.getByPlaceholderText(
        `Um por linha. Vazio = lista padrão (${SABORES_DOCES.length} sabores).`,
      ),
    ).toBeInTheDocument()
  })

  // Guarda de fonte: um placeholder escrito à mão (ex.: "(21 sabores)")
  // passaria pelo teste de render acima porque as listas têm 21 e 6 hoje.
  it('não escreve a contagem de sabores à mão no código-fonte', () => {
    expect(settingsCardapioSource).toContain('SABORES_SALGADOS.length')
    expect(settingsCardapioSource).toContain('SABORES_DOCES.length')
    expect(settingsCardapioSource).not.toMatch(/lista padrão \(\d+ sabores?\)/)
  })
})
