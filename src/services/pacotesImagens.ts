import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { firebase } from '@/lib/firebase'
import type { IlhaPacoteId } from '@/types/orcamento'

/** Limite de 5 MB por imagem — o mesmo valor das regras do Storage. */
export const TAMANHO_MAXIMO_IMAGEM_BYTES = 5 * 1024 * 1024

export const TIPOS_IMAGEM_ACEITOS = ['image/jpeg', 'image/png', 'image/webp'] as const

export type TipoImagemAceito = (typeof TIPOS_IMAGEM_ACEITOS)[number]

export type MotivoImagemInvalida = 'tipo' | 'tamanho' | 'vazio'

export class ImagemPacoteInvalidaError extends Error {
  readonly motivo: MotivoImagemInvalida

  constructor(motivo: MotivoImagemInvalida) {
    const mensagens: Record<MotivoImagemInvalida, string> = {
      tipo: 'Escolha uma imagem JPG, PNG ou WebP.',
      tamanho: 'A imagem precisa ter no máximo 5 MB.',
      vazio: 'O arquivo escolhido está vazio.',
    }
    super(mensagens[motivo])
    this.name = 'ImagemPacoteInvalidaError'
    this.motivo = motivo
  }
}

/** Valida tipo e tamanho antes de tocar o Storage (e espelha as regras). */
export function validarImagemPacote(arquivo: Pick<File, 'type' | 'size'>): void {
  if (arquivo.size <= 0) throw new ImagemPacoteInvalidaError('vazio')
  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM_BYTES) throw new ImagemPacoteInvalidaError('tamanho')
  if (!(TIPOS_IMAGEM_ACEITOS as readonly string[]).includes(arquivo.type)) {
    throw new ImagemPacoteInvalidaError('tipo')
  }
}

/** Caminho determinístico no bucket: um objeto por pacote/usuário. */
export function caminhoImagemPacote(uid: string, pacoteId: IlhaPacoteId): string {
  return `users/${uid}/pacotes/${pacoteId}`
}

export type ServicoPacotesImagens = {
  enviar: (uid: string, pacoteId: IlhaPacoteId, arquivo: File) => Promise<string>
  remover: (uid: string, pacoteId: IlhaPacoteId) => Promise<void>
}

function codigoDoErro(erro: unknown): string | undefined {
  if (typeof erro !== 'object' || erro === null || !('code' in erro)) return undefined
  const codigo = (erro as { code?: unknown }).code
  return typeof codigo === 'string' ? codigo : undefined
}

export function mensagemErroImagem(erro: unknown): string {
  if (erro instanceof ImagemPacoteInvalidaError) return erro.message
  switch (codigoDoErro(erro)) {
    case 'storage/unauthorized':
      return 'Sem permissão para alterar a imagem. Confirme se você está logado e tente de novo.'
    case 'storage/canceled':
      return 'O envio foi cancelado. Tente de novo.'
    case 'storage/quota-exceeded':
      return 'O armazenamento está cheio. Fale com o suporte.'
    default:
      return 'Não foi possível concluir a operação com a imagem. Tente de novo.'
  }
}

export function criarServicoPacotesImagensFirebase(): ServicoPacotesImagens {
  return {
    async enviar(uid, pacoteId, arquivo) {
      validarImagemPacote(arquivo)
      const destino = ref(firebase.storage, caminhoImagemPacote(uid, pacoteId))
      await uploadBytes(destino, arquivo, { contentType: arquivo.type })
      return getDownloadURL(destino)
    },

    async remover(uid, pacoteId) {
      try {
        await deleteObject(ref(firebase.storage, caminhoImagemPacote(uid, pacoteId)))
      } catch (erro) {
        // Resetar para a arte padrão não pode falhar porque o objeto já não existe.
        if (codigoDoErro(erro) !== 'storage/object-not-found') throw erro
      }
    },
  }
}

function lerComoDataUrl(arquivo: File): Promise<string> {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader()
    leitor.onload = () => {
      if (typeof leitor.result === 'string') resolver(leitor.result)
      else rejeitar(new Error('Não foi possível ler o arquivo de imagem.'))
    }
    leitor.onerror = () => rejeitar(leitor.error ?? new Error('Falha ao ler a imagem.'))
    leitor.readAsDataURL(arquivo)
  })
}

/**
 * Stub em memória usado **somente** pelo Playwright: o E2E não fala com o
 * Firebase Storage real. A imagem vira um data URL, que o editor e o PDF
 * renderizam igual a uma URL do bucket.
 */
export function criarServicoPacotesImagensE2E(): ServicoPacotesImagens {
  return {
    async enviar(_uid, _pacoteId, arquivo) {
      validarImagemPacote(arquivo)
      return lerComoDataUrl(arquivo)
    },
    remover() {
      return Promise.resolve()
    },
  }
}

type EnvStorage = {
  DEV?: boolean
  PROD?: boolean
  VITE_STORAGE_E2E?: string
}

export function usarStorageE2E(env: EnvStorage = import.meta.env): boolean {
  return !env.PROD && Boolean(env.DEV) && env.VITE_STORAGE_E2E === 'true'
}

export const pacotesImagensService: ServicoPacotesImagens = usarStorageE2E()
  ? criarServicoPacotesImagensE2E()
  : criarServicoPacotesImagensFirebase()
