import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useConfigParaPdfIlha } from '@/hooks/useConfigParaPdfIlha'
import { makeConfig } from '../../helpers'

const { preparar } = vi.hoisted(() => ({ preparar: vi.fn() }))

vi.mock('@/services/ilhaImagens', () => ({
  prepararImagensPacotesParaPdf: preparar,
}))

beforeEach(() => {
  preparar.mockReset()
})

describe('useConfigParaPdfIlha', () => {
  it('não prepara nada quando não há imagem configurada', () => {
    const config = makeConfig()
    const { result } = renderHook(() => useConfigParaPdfIlha(config))

    expect(result.current.pdf.ilha.imagens).toEqual({})
    expect(preparar).not.toHaveBeenCalled()
  })

  it('começa na arte padrão e troca para as imagens preparadas depois', async () => {
    const config = makeConfig({
      pdf: { ilha: { imagens: { lanchinhos: 'https://storage.example/lanchinhos.png' } } },
    })
    const preparada = makeConfig({
      pdf: { ilha: { imagens: { lanchinhos: 'data:image/png;base64,AAAA' } } },
    })
    let concluir: (valor: typeof preparada) => void = () => {}
    preparar.mockReturnValueOnce(new Promise((resolver) => (concluir = resolver)))

    const { result } = renderHook(() => useConfigParaPdfIlha(config))

    // Primeiro render: nenhuma URL remota chega ao react-pdf.
    expect(result.current.pdf.ilha.imagens).toEqual({})
    expect(preparar).toHaveBeenCalledWith(config)

    concluir(preparada)

    await waitFor(() =>
      expect(result.current.pdf.ilha.imagens).toEqual({
        lanchinhos: 'data:image/png;base64,AAAA',
      }),
    )
  })
})
