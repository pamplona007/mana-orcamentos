import { useCallback, useRef, useState } from 'react'
import type { Baixando } from '@/components/OrcamentoToolbar'
import type { DocumentoRodizio } from '@/hooks/useRodizioAcoes'
import type { DocumentoIlha } from '@/hooks/useIlhaAcoes'

type Retorno = {
  baixando: Baixando
  erroDownload: string | null
  baixar: (pretoBranco: boolean) => void
}

/**
 * Controla o download do PDF a partir da página do editor. A geração carrega
 * `@/pdf/baixarPdf` (e com ele o renderer) só no clique. A elegibilidade já
 * chega resolvida em `bloqueado`, pela mesma `verificarDownload` do preview.
 */
export function useDownloadOrcamento(
  documento: DocumentoRodizio | DocumentoIlha,
  fileName: string,
  bloqueado: boolean,
): Retorno {
  const [baixando, setBaixando] = useState<Baixando>(null)
  const [erroDownload, setErroDownload] = useState<string | null>(null)
  const emAndamento = useRef(false)

  const baixar = useCallback(
    (pretoBranco: boolean) => {
      if (bloqueado || emAndamento.current) return
      emAndamento.current = true
      setBaixando(pretoBranco ? 'preto-branco' : 'colorido')
      setErroDownload(null)

      void import('@/pdf/baixarPdf')
        .then((modulo) =>
          documento.tipo === 'rodizio'
            ? modulo.baixarPdfRodizio(documento, { pretoBranco, fileName })
            : modulo.baixarPdfIlha(documento, { pretoBranco, fileName }),
        )
        .catch(() => {
          setErroDownload('Não foi possível gerar o PDF. Tente novamente.')
        })
        .finally(() => {
          emAndamento.current = false
          setBaixando(null)
        })
    },
    [bloqueado, documento, fileName],
  )

  return { baixando, erroDownload, baixar }
}
