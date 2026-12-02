import { beforeEach, describe, expect, it, vi } from 'vitest'

const { storageFake } = vi.hoisted(() => ({ storageFake: { storageFake: true } }))

vi.mock('@/lib/firebase', () => ({
  firebase: { storage: storageFake },
}))

vi.mock('firebase/storage', () => ({
  ref: vi.fn((storage: unknown, caminho: string) => ({ storage, caminho })),
  uploadBytes: vi.fn(),
  getDownloadURL: vi.fn(),
  deleteObject: vi.fn(),
}))

import {
  TAMANHO_MAXIMO_IMAGEM_BYTES,
  ImagemPacoteInvalidaError,
  caminhoImagemPacote,
  criarServicoPacotesImagensE2E,
  criarServicoPacotesImagensFirebase,
  mensagemErroImagem,
  usarStorageE2E,
  validarImagemPacote,
} from '@/services/pacotesImagens'
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'

function arquivo(tipo = 'image/png', tamanho = 4): File {
  return new File([new Uint8Array(tamanho)], 'pacote.png', { type: tipo })
}

beforeEach(() => {
  vi.mocked(uploadBytes).mockResolvedValue({} as never)
  vi.mocked(getDownloadURL).mockResolvedValue('https://storage.example/pacote.png')
  vi.mocked(deleteObject).mockResolvedValue(undefined as never)
})

describe('validarImagemPacote', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])('aceita %s', (tipo) => {
    expect(() => validarImagemPacote(arquivo(tipo))).not.toThrow()
  })

  it('rejeita formato que não é imagem suportada', () => {
    expect(() => validarImagemPacote(arquivo('image/gif'))).toThrowError(
      'Escolha uma imagem JPG, PNG ou WebP.',
    )
  })

  it('rejeita arquivo acima do limite', () => {
    expect(() =>
      validarImagemPacote({ type: 'image/png', size: TAMANHO_MAXIMO_IMAGEM_BYTES + 1 }),
    ).toThrowError('A imagem precisa ter no máximo 5 MB.')
  })

  it('rejeita arquivo vazio', () => {
    expect(() => validarImagemPacote({ type: 'image/png', size: 0 })).toThrowError(
      'O arquivo escolhido está vazio.',
    )
  })

  it('expõe o motivo no erro', () => {
    try {
      validarImagemPacote(arquivo('text/plain'))
    } catch (erro) {
      expect(erro).toBeInstanceOf(ImagemPacoteInvalidaError)
      expect((erro as ImagemPacoteInvalidaError).motivo).toBe('tipo')
    }
  })
})

describe('mensagemErroImagem', () => {
  it('mantém a mensagem dos erros de validação', () => {
    const erro = new ImagemPacoteInvalidaError('tamanho')
    expect(mensagemErroImagem(erro)).toBe(erro.message)
  })

  it('traduz os códigos conhecidos do Storage', () => {
    expect(mensagemErroImagem({ code: 'storage/unauthorized' })).toMatch(/Sem permissão/)
    expect(mensagemErroImagem({ code: 'storage/canceled' })).toMatch(/cancelado/)
    expect(mensagemErroImagem({ code: 'storage/quota-exceeded' })).toMatch(/cheio/)
  })

  it('cai numa mensagem genérica para o resto', () => {
    expect(mensagemErroImagem(new Error('boom'))).toMatch(/Não foi possível/)
  })
})

describe('caminhoImagemPacote', () => {
  it('escopa por usuário e por pacote', () => {
    expect(caminhoImagemPacote('uid-1', 'acaiPremium')).toBe(
      'users/uid-1/pacotes/acaiPremium',
    )
  })
})

describe('criarServicoPacotesImagensFirebase', () => {
  const servico = criarServicoPacotesImagensFirebase()

  it('envia a imagem e devolve a URL pública', async () => {
    const imagem = arquivo()

    const url = await servico.enviar('uid-1', 'lanchinhos', imagem)

    expect(ref).toHaveBeenCalledWith(storageFake, 'users/uid-1/pacotes/lanchinhos')
    expect(uploadBytes).toHaveBeenCalledWith(
      { storage: storageFake, caminho: 'users/uid-1/pacotes/lanchinhos' },
      imagem,
      { contentType: 'image/png' },
    )
    expect(getDownloadURL).toHaveBeenCalledOnce()
    expect(url).toBe('https://storage.example/pacote.png')
  })

  it('não toca o Storage quando o arquivo é inválido', async () => {
    await expect(
      servico.enviar('uid-1', 'lanchinhos', arquivo('application/pdf')),
    ).rejects.toBeInstanceOf(ImagemPacoteInvalidaError)
    expect(uploadBytes).not.toHaveBeenCalled()
  })

  it('remove o objeto do caminho do usuário', async () => {
    await servico.remover('uid-1', 'acaiEssencial')

    expect(deleteObject).toHaveBeenCalledWith({
      storage: storageFake,
      caminho: 'users/uid-1/pacotes/acaiEssencial',
    })
  })

  it('ignora objeto que já não existe', async () => {
    vi.mocked(deleteObject).mockRejectedValueOnce({ code: 'storage/object-not-found' })

    await expect(servico.remover('uid-1', 'lanchinhos')).resolves.toBeUndefined()
  })

  it('propaga outros erros de remoção', async () => {
    vi.mocked(deleteObject).mockRejectedValueOnce({ code: 'storage/unauthorized' })

    await expect(servico.remover('uid-1', 'lanchinhos')).rejects.toMatchObject({
      code: 'storage/unauthorized',
    })
  })
})

describe('criarServicoPacotesImagensE2E', () => {
  const servico = criarServicoPacotesImagensE2E()

  it('devolve um data URL da imagem enviada', async () => {
    const url = await servico.enviar('uid-e2e', 'lanchinhos', arquivo())

    expect(url.startsWith('data:image/png;base64,')).toBe(true)
  })

  it('valida o arquivo como o serviço real', async () => {
    await expect(servico.enviar('uid-e2e', 'lanchinhos', arquivo('image/gif'))).rejects.toThrow()
  })

  it('remove sem falar com a rede', async () => {
    await expect(servico.remover('uid-e2e', 'lanchinhos')).resolves.toBeUndefined()
  })
})

describe('usarStorageE2E', () => {
  it('só liga em dev com a flag explícita', () => {
    expect(usarStorageE2E({ DEV: true, PROD: false, VITE_STORAGE_E2E: 'true' })).toBe(true)
    expect(usarStorageE2E({ DEV: true, PROD: false })).toBe(false)
    expect(usarStorageE2E({ DEV: false, PROD: true, VITE_STORAGE_E2E: 'true' })).toBe(false)
  })
})
