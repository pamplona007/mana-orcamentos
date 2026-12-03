import { createElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('@/services/firestoreOrcamentos', async () => {
  const { fakeOrcamentosService } = await import('../../helpers/fakeOrcamentos')
  return { orcamentosService: fakeOrcamentosService }
})

// O painel é `lazy()` nas páginas. O factory só roda quando o módulo é
// realmente importado — é isso que prova que o renderer do PDF não entra na
// primeira carga do editor (regressão apontada na revisão da PAMP-306).
const { painelImportado } = vi.hoisted(() => ({ painelImportado: vi.fn() }))

vi.mock('@/components/PreviewPanel', () => {
  painelImportado()
  return {
    PreviewPanel: () => createElement('div', { 'data-testid': 'painel-preview' }),
  }
})

import { Editor } from '@/pages/Editor'
import { Ilha } from '@/pages/Ilha'
import { renderWithProviders } from '../../helpers'

describe('carregamento lazy do painel de preview', () => {
  it('não importa o painel (rodízio nem Ilha) antes de abrir o preview', async () => {
    const user = userEvent.setup()

    const rodizio = renderWithProviders(<Editor />)
    await screen.findByRole('heading', { name: 'Cliente e evento' })
    expect(painelImportado).not.toHaveBeenCalled()
    rodizio.unmount()

    renderWithProviders(<Ilha />)
    await screen.findByRole('heading', { name: 'Itens do orçamento' })
    expect(painelImportado).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Abrir preview' }))

    await waitFor(() => expect(painelImportado).toHaveBeenCalled())
    expect(await screen.findByTestId('painel-preview')).toBeInTheDocument()
  })
})
