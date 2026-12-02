import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  imagemPacotePadrao,
  prepararImagensPacotesParaPdf,
  resolverImagemPacote,
} from '@/services/ilhaImagens'
import { makeConfig } from '../../helpers'

describe('imagens dos pacotes da Ilha', () => {
  it('a arte padrão de cada pacote é a empacotada no app', () => {
    expect(imagemPacotePadrao('lanchinhos')).toMatch(/lanchinhos-mana/)
    expect(imagemPacotePadrao('acaiEssencial')).toMatch(/acai-rodizio-essencial/)
    expect(imagemPacotePadrao('acaiPremium')).toMatch(/acai-rodizio-premium/)
  })

  it('usa a arte padrão quando não há imagem configurada', () => {
    const config = makeConfig()
    expect(resolverImagemPacote('lanchinhos', config)).toBe(imagemPacotePadrao('lanchinhos'))
  })

  it('usa a URL do cliente quando configurada', () => {
    const config = makeConfig({
      pdf: { ilha: { imagens: { acaiPremium: 'https://storage.example/premium.png' } } },
    })
    expect(resolverImagemPacote('acaiPremium', config)).toBe(
      'https://storage.example/premium.png',
    )
    // Pacotes sem URL continuam na arte padrão.
    expect(resolverImagemPacote('lanchinhos', config)).toBe(imagemPacotePadrao('lanchinhos'))
  })

  it('ignora URL vazia e cai para a arte padrão', () => {
    const config = makeConfig({ pdf: { ilha: { imagens: { lanchinhos: '   ' } } } })
    expect(resolverImagemPacote('lanchinhos', config)).toBe(imagemPacotePadrao('lanchinhos'))
  })
})

describe('preparar imagens para o PDF', () => {
  const originalFetch = globalThis.fetch

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  function mockFetch(impl: (url: string) => Promise<Response>) {
    globalThis.fetch = vi.fn((entrada: RequestInfo | URL) =>
      impl(String(entrada)),
    ) as typeof fetch
  }

  function responseComBlob(blob: Blob): Response {
    return { ok: true, blob: async () => blob } as Response
  }

  it('baixa a URL configurada e devolve data URL para o PDF', async () => {
    mockFetch(async () =>
      responseComBlob(new Blob(['abc'], { type: 'image/png' })),
    )
    const config = makeConfig({
      pdf: { ilha: { imagens: { lanchinhos: 'https://storage.example/lanchinhos.png' } } },
    })

    const preparada = await prepararImagensPacotesParaPdf(config)

    expect(globalThis.fetch).toHaveBeenCalledWith('https://storage.example/lanchinhos.png')
    expect(preparada.pdf.ilha.imagens.lanchinhos).toMatch(/^data:image\/png;base64,/)
    expect(preparada.pdf.ilha.pacotes).toEqual(config.pdf.ilha.pacotes)
  })

  it('remove a URL quando a resposta não é OK', async () => {
    mockFetch(async () => ({ ok: false }) as Response)
    const config = makeConfig({
      pdf: { ilha: { imagens: { acaiEssencial: 'https://storage.example/sumiu.png' } } },
    })

    const preparada = await prepararImagensPacotesParaPdf(config)

    expect(preparada.pdf.ilha.imagens.acaiEssencial).toBeUndefined()
  })

  it('remove a URL quando o conteúdo não é imagem', async () => {
    mockFetch(async () => responseComBlob(new Blob(['html'], { type: 'text/html' })))
    const config = makeConfig({
      pdf: { ilha: { imagens: { acaiPremium: 'https://storage.example/erro' } } },
    })

    const preparada = await prepararImagensPacotesParaPdf(config)

    expect(preparada.pdf.ilha.imagens.acaiPremium).toBeUndefined()
  })

  it('não deixa a geração quebrar quando o fetch falha', async () => {
    mockFetch(async () => {
      throw new Error('CORS')
    })
    const config = makeConfig({
      pdf: { ilha: { imagens: { lanchinhos: 'https://storage.example/quebrada.png' } } },
    })

    await expect(prepararImagensPacotesParaPdf(config)).resolves.toMatchObject({
      pdf: { ilha: { imagens: {} } },
    })
  })

  it('mantém data URL sem baixar de novo', async () => {
    mockFetch(async () => {
      throw new Error('não deveria chamar')
    })
    const dataUrl = 'data:image/png;base64,AAAA'
    const config = makeConfig({ pdf: { ilha: { imagens: { lanchinhos: dataUrl } } } })

    const preparada = await prepararImagensPacotesParaPdf(config)

    expect(globalThis.fetch).not.toHaveBeenCalled()
    expect(preparada.pdf.ilha.imagens.lanchinhos).toBe(dataUrl)
  })

  it('não mexe em config sem imagens', async () => {
    mockFetch(async () => {
      throw new Error('não deveria chamar')
    })

    const preparada = await prepararImagensPacotesParaPdf(makeConfig())

    expect(globalThis.fetch).not.toHaveBeenCalled()
    expect(preparada.pdf.ilha.imagens).toEqual({})
  })
})
