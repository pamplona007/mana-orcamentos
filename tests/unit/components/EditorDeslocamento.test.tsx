import { describe, expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EditorDeslocamento } from '@/components/EditorDeslocamento'
import { useConfig } from '@/hooks/useConfig'
import { useOrcamento } from '@/hooks/useOrcamento'
import { renderWithProviders } from '../../helpers'

function AlterarPadraoDeslocamento({ valor }: { valor: number }) {
  const { setEditor } = useConfig()
  return (
    <button
      type="button"
      onClick={() => setEditor({ deslocamentoPadrao: { ativo: false, valor } })}
    >
      Definir padrão {valor}
    </button>
  )
}

function TotalDeslocamento() {
  const { totais } = useOrcamento()
  return <output aria-label="Deslocamento no total">{totais.premium.deslocamento}</output>
}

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

  describe('valor padrão ao ligar', () => {
    it('usa o padrão atual da configuração, não o valor de quando o app abriu', async () => {
      const user = userEvent.setup()
      renderWithProviders(
        <>
          <EditorDeslocamento />
          <AlterarPadraoDeslocamento valor={200} />
        </>,
        { config: { editor: { deslocamentoPadrao: { ativo: false, valor: 150 } } } },
      )

      await user.click(screen.getByRole('button', { name: 'Definir padrão 200' }))
      await user.click(screen.getByRole('button', { name: /Deslocamento \(~R\$\s*200,00\)/ }))

      expect(screen.getByLabelText('Valor do deslocamento (R$)')).toHaveValue(200)
    })

    it('o total soma o padrão atual ao ligar depois de mudar a configuração', async () => {
      const user = userEvent.setup()
      renderWithProviders(
        <>
          <EditorDeslocamento />
          <TotalDeslocamento />
          <AlterarPadraoDeslocamento valor={200} />
        </>,
        { config: { editor: { deslocamentoPadrao: { ativo: false, valor: 150 } } } },
      )

      await user.click(screen.getByRole('button', { name: 'Definir padrão 200' }))
      await user.click(screen.getByRole('button', { name: /Deslocamento \(~R\$\s*200,00\)/ }))

      expect(screen.getByLabelText('Deslocamento no total')).toHaveTextContent(/^200$/)
    })

    it('ao religar depois de digitar outro valor, volta ao padrão atual', async () => {
      const user = userEvent.setup()
      renderWithProviders(
        <>
          <EditorDeslocamento />
          <AlterarPadraoDeslocamento valor={200} />
        </>,
        { config: { editor: { deslocamentoPadrao: { ativo: false, valor: 150 } } } },
      )

      await user.click(screen.getByRole('button', { name: 'Definir padrão 200' }))
      const toggle = screen.getByRole('button', { name: /Deslocamento \(~R\$\s*200,00\)/ })
      await user.click(toggle)

      fireEvent.change(screen.getByLabelText('Valor do deslocamento (R$)'), {
        target: { value: '180' },
      })
      expect(screen.getByLabelText('Valor do deslocamento (R$)')).toHaveValue(180)

      await user.click(toggle)
      expect(screen.queryByLabelText('Valor do deslocamento (R$)')).not.toBeInTheDocument()

      await user.click(toggle)
      expect(screen.getByLabelText('Valor do deslocamento (R$)')).toHaveValue(200)
    })
  })
})
