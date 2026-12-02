import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SettingsPacotesImagens } from '@/components/SettingsPacotesImagens'
import { useConfig } from '@/hooks/useConfig'
import { imagemPacotePadrao } from '@/services/ilhaImagens'
import { renderWithProviders } from '../../helpers'
import type { DeepPartial } from '../../helpers/factories'
import type { Config } from '@/types/config'

const { enviar, remover } = vi.hoisted(() => ({
  enviar: vi.fn(),
  remover: vi.fn(),
}))

vi.mock('@/services/pacotesImagens', () => ({
  pacotesImagensService: { enviar, remover },
  mensagemErroImagem: (erro: unknown) =>
    erro instanceof Error ? erro.message : 'Não foi possível concluir a operação com a imagem.',
}))

function Sonda() {
  const { config } = useConfig()
  return (
    <p data-testid="imagens-config">{JSON.stringify(config.pdf.ilha.imagens)}</p>
  )
}

function montar(config?: DeepPartial<Config>, user?: null) {
  return renderWithProviders(
    <>
      <SettingsPacotesImagens />
      <Sonda />
    </>,
    { config, user },
  )
}

function imagem(nome = 'pacote.png'): File {
  return new File([new Uint8Array([1, 2, 3])], nome, { type: 'image/png' })
}

beforeEach(() => {
  enviar.mockReset()
  remover.mockReset()
  enviar.mockResolvedValue('https://storage.example/pacote.png')
  remover.mockResolvedValue(undefined)
})

describe('SettingsPacotesImagens', () => {
  it('lista os três pacotes com a arte padrão e sem ação de reset', () => {
    montar()

    expect(screen.getByRole('heading', { name: 'Imagens dos pacotes' })).toBeInTheDocument()
    expect(screen.getByText('Lanchinhos Maná')).toBeInTheDocument()
    expect(screen.getByText('Maná Açaí Rodízio — Essencial')).toBeInTheDocument()
    expect(screen.getByText('Maná Açaí Rodízio — Premium')).toBeInTheDocument()
    expect(screen.getAllByText('Arte padrão')).toHaveLength(3)
    expect(screen.queryByRole('button', { name: /Usar imagem padrão/ })).not.toBeInTheDocument()
    expect(screen.getByTestId('imagem-pacote-lanchinhos')).toHaveAttribute(
      'src',
      imagemPacotePadrao('lanchinhos'),
    )
  })

  it('envia a imagem, mostra o carregamento e grava a URL na config', async () => {
    const user = userEvent.setup()
    let concluir: (url: string) => void = () => {}
    enviar.mockReturnValueOnce(new Promise<string>((resolver) => (concluir = resolver)))
    montar()

    await user.upload(
      screen.getByLabelText('Enviar imagem — Lanchinhos Maná'),
      imagem(),
    )

    expect(screen.getByRole('button', { name: 'Enviando…' })).toBeDisabled()
    expect(enviar).toHaveBeenCalledWith('test-uid', 'lanchinhos', expect.any(File))

    concluir('https://storage.example/lanchinhos.png')

    await waitFor(() =>
      expect(screen.getByTestId('imagens-config')).toHaveTextContent(
        'https://storage.example/lanchinhos.png',
      ),
    )
    expect(screen.getByTestId('imagem-pacote-lanchinhos')).toHaveAttribute(
      'src',
      'https://storage.example/lanchinhos.png',
    )
    expect(screen.getByText('Imagem do cliente')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Usar imagem padrão' }),
    ).toBeInTheDocument()
  })

  it('mostra o erro de envio e mantém a arte padrão', async () => {
    const user = userEvent.setup()
    enviar.mockRejectedValueOnce(new Error('Falha no upload'))
    montar()

    await user.upload(
      screen.getByLabelText('Enviar imagem — Maná Açaí Rodízio — Premium'),
      imagem('acai.png'),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('Falha no upload')
    expect(screen.getByTestId('imagens-config')).toHaveTextContent('{}')
  })

  it('remove a imagem e volta para a arte padrão', async () => {
    const user = userEvent.setup()
    montar({ pdf: { ilha: { imagens: { lanchinhos: 'https://storage.example/antiga.png' } } } })

    await user.click(screen.getByRole('button', { name: 'Usar imagem padrão' }))

    expect(remover).toHaveBeenCalledWith('test-uid', 'lanchinhos')
    await waitFor(() =>
      expect(screen.getByTestId('imagens-config')).toHaveTextContent('{}'),
    )
    expect(screen.getByTestId('imagem-pacote-lanchinhos')).toHaveAttribute(
      'src',
      imagemPacotePadrao('lanchinhos'),
    )
  })

  it('restaura a arte padrão mesmo quando a remoção no Storage falha', async () => {
    const user = userEvent.setup()
    remover.mockRejectedValueOnce(new Error('Sem rede'))
    montar({ pdf: { ilha: { imagens: { lanchinhos: 'https://storage.example/antiga.png' } } } })

    await user.click(screen.getByRole('button', { name: 'Usar imagem padrão' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Imagem padrão restaurada, mas não foi possível apagar a imagem anterior do Storage.',
    )
    expect(screen.getByTestId('imagens-config')).toHaveTextContent('{}')
    expect(screen.getByTestId('imagem-pacote-lanchinhos')).toHaveAttribute(
      'src',
      imagemPacotePadrao('lanchinhos'),
    )
  })

  it('cai para a arte padrão quando a imagem configurada não carrega', async () => {
    const user = userEvent.setup()
    montar({ pdf: { ilha: { imagens: { lanchinhos: 'https://storage.example/quebrada.png' } } } })
    const preview = screen.getByTestId('imagem-pacote-lanchinhos')
    expect(preview).toHaveAttribute('src', 'https://storage.example/quebrada.png')

    preview.dispatchEvent(new Event('error'))

    await waitFor(() =>
      expect(preview).toHaveAttribute('src', imagemPacotePadrao('lanchinhos')),
    )
    // A config continua com a URL — o fallback é só visual.
    expect(screen.getByTestId('imagens-config')).toHaveTextContent('quebrada.png')
    await user.click(screen.getByRole('button', { name: 'Usar imagem padrão' }))
  })

  it('exige usuário autenticado para enviar', async () => {
    const user = userEvent.setup()
    montar(undefined, null)

    await user.upload(
      screen.getByLabelText('Enviar imagem — Lanchinhos Maná'),
      imagem(),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Entre na sua conta para alterar as imagens dos pacotes.',
    )
    expect(enviar).not.toHaveBeenCalled()
  })
})
