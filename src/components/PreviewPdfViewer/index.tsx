import type { ComponentProps } from 'react'
import { PDFViewer } from '@react-pdf/renderer'
import styles from './styles.module.scss'

type PdfDocument = ComponentProps<typeof PDFViewer>['children']

type PreviewPdfViewerProps = {
  /** Documento `@react-pdf/renderer` já montado (rodízio ou Ilha). */
  documento: PdfDocument
  titulo?: string
  /** Classe da seção; permite ao painel ocupar a altura disponível. */
  className?: string
  /** Altura do viewer. O padrão é o do layout antigo de preview. */
  altura?: string
}

/**
 * Viewer do PDF compartilhado. O documento chega pronto porque cada tipo tem o
 * seu (`OrcamentoPDF` no rodízio, `OrcamentoIlhaPDF` na Ilha); assim a mesma
 * superfície serve ao `PreviewPanel` sem duplicar o `PDFViewer`.
 */
export function PreviewPdfViewer({
  documento,
  titulo = 'Pré-visualização do PDF',
  className,
  altura = '70vh',
}: PreviewPdfViewerProps) {
  return (
    <section className={className ?? styles.cardWide}>
      <span className={styles.cardEyebrow}>{titulo}</span>
      <PDFViewer
        style={{ width: '100%', height: altura, border: 'none' }}
        showToolbar={false}
      >
        {documento}
      </PDFViewer>
    </section>
  )
}
