import { pdf } from '@react-pdf/renderer'
import { OrcamentoPDF } from '@/pdf/OrcamentoPDF'
import { OrcamentoPDFPrint } from '@/pdf/OrcamentoPDFPrint'
import { OrcamentoIlhaPDF } from '@/pdf/OrcamentoIlhaPDF'
import { OrcamentoIlhaPDFPrint } from '@/pdf/OrcamentoIlhaPDFPrint'
import type { DocumentoRodizio } from '@/hooks/useRodizioAcoes'
import type { DocumentoIlha } from '@/hooks/useIlhaAcoes'

type OpcoesDownload = { pretoBranco: boolean; fileName: string }

function salvarBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Gera e baixa o PDF do rodízio sob demanda. Este módulo só é carregado
 * dinamicamente no clique do botão — é o que mantém o `@react-pdf/renderer`
 * fora do chunk do editor (débito PAMP-286).
 */
export async function baixarPdfRodizio(
  documento: DocumentoRodizio,
  { pretoBranco, fileName }: OpcoesDownload,
): Promise<void> {
  const elemento = pretoBranco ? (
    <OrcamentoPDFPrint
      orcamento={documento.orcamento}
      totais={documento.totais}
      validadeISO={documento.validadeISO}
      config={documento.config}
    />
  ) : (
    <OrcamentoPDF
      orcamento={documento.orcamento}
      totais={documento.totais}
      validadeISO={documento.validadeISO}
      config={documento.config}
    />
  )

  const blob = await pdf(elemento).toBlob()
  salvarBlob(blob, pretoBranco ? fileName.replace('.pdf', '-pb.pdf') : fileName)
}

/** Mesma geração sob demanda para o PDF da Ilha de pizzas. */
export async function baixarPdfIlha(
  documento: DocumentoIlha,
  { pretoBranco, fileName }: OpcoesDownload,
): Promise<void> {
  const elemento = pretoBranco ? (
    <OrcamentoIlhaPDFPrint
      orcamento={documento.orcamento}
      totais={documento.totais}
      validadeISO={documento.validadeISO}
      config={documento.config}
    />
  ) : (
    <OrcamentoIlhaPDF
      orcamento={documento.orcamento}
      totais={documento.totais}
      validadeISO={documento.validadeISO}
      config={documento.config}
    />
  )

  const blob = await pdf(elemento).toBlob()
  salvarBlob(blob, pretoBranco ? fileName.replace('.pdf', '-pb.pdf') : fileName)
}
