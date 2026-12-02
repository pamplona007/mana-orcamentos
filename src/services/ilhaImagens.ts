import { PACOTES_ILHA, pacotePorId } from '@/services/ilha'
import type { IlhaPacoteId } from '@/types/orcamento'
import type { Config, ConfigPdfIlhaImagens } from '@/types/config'

/** Arte temporária empacotada, usada quando o cliente ainda não enviou a sua. */
export function imagemPacotePadrao(id: IlhaPacoteId): string {
  return pacotePorId(id).imagem
}

/**
 * Resolve a imagem de um pacote para o editor/PDF: a URL configurada pelo
 * cliente (Firebase Storage) quando existe; senão, a arte temporária do app.
 * Nunca devolve vazio — a página de pacotes não pode quebrar por falta de
 * configuração.
 */
export function resolverImagemPacote(id: IlhaPacoteId, config: Config): string {
  const configurada = config.pdf.ilha.imagens[id]?.trim()
  return configurada ? configurada : imagemPacotePadrao(id)
}

const PREFIXO_DATA_IMAGE = 'data:image/'

function lerBlobComoDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader()
    leitor.onload = () => {
      if (typeof leitor.result === 'string') resolver(leitor.result)
      else rejeitar(new Error('Não foi possível ler a imagem.'))
    }
    leitor.onerror = () => rejeitar(leitor.error ?? new Error('Falha ao ler a imagem.'))
    leitor.readAsDataURL(blob)
  })
}

/**
 * Baixa uma URL de imagem e devolve um data URL. O PDF do react-pdf busca a
 * imagem com `fetch`; se a URL configurada estiver quebrada (objeto apagado,
 * sem CORS etc.) a geração inteira aborta. Convertendo antes, a falha vira
 * `null` e o chamador cai para a arte padrão.
 */
export async function imagemParaDataUrl(url: string): Promise<string | null> {
  try {
    const resposta = await fetch(url)
    if (!resposta.ok) return null
    const blob = await resposta.blob()
    if (!blob.type.startsWith('image/')) return null
    return await lerBlobComoDataUrl(blob)
  } catch {
    return null
  }
}

/**
 * Prepara a config usada **só pelo PDF**: cada imagem configurada é baixada e
 * convertida em data URL. URLs que falharem são removidas, então
 * `resolverImagemPacote` usa a arte padrão e o documento nunca aborta por causa
 * de uma imagem quebrada.
 */
export async function prepararImagensPacotesParaPdf(config: Config): Promise<Config> {
  const imagens: ConfigPdfIlhaImagens = {}
  await Promise.all(
    PACOTES_ILHA.map(async (pacote) => {
      const url = config.pdf.ilha.imagens[pacote.id]?.trim()
      if (!url) return
      if (url.startsWith(PREFIXO_DATA_IMAGE)) {
        imagens[pacote.id] = url
        return
      }
      const dataUrl = await imagemParaDataUrl(url)
      if (dataUrl) imagens[pacote.id] = dataUrl
    }),
  )
  return {
    ...config,
    pdf: { ...config.pdf, ilha: { ...config.pdf.ilha, imagens } },
  }
}
