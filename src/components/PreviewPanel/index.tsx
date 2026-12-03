import { useEffect, useRef, type ReactNode } from 'react'
import { IconX } from '@tabler/icons-react'
import { PDFViewer } from '@react-pdf/renderer'
import { OrcamentoPDF } from '@/pdf/OrcamentoPDF'
import { OrcamentoPDFPrint } from '@/pdf/OrcamentoPDFPrint'
import { OrcamentoIlhaPDF } from '@/pdf/OrcamentoIlhaPDF'
import { OrcamentoIlhaPDFPrint } from '@/pdf/OrcamentoIlhaPDFPrint'
import { PreviewActions } from '@/components/PreviewActions'
import type { DocumentoRodizio } from '@/hooks/useRodizioAcoes'
import type { DocumentoIlha } from '@/hooks/useIlhaAcoes'
import styles from './styles.module.scss'

type AcoesPreview = {
  salvo: boolean
  salvando: boolean
  erroSalvar: string | null
  onSalvar: () => void
  fileName: string
  whatsappLink: string
  downloadBloqueado: boolean
  avisoDownload: string | null
}

type PreviewPanelBase = AcoesPreview & {
  aberto: boolean
  onFechar: () => void
  titulo: string
  eyebrow: string
  summary: ReactNode
}

export type PreviewPanelProps = PreviewPanelBase &
  (
    | { tipo: 'rodizio'; documento: DocumentoRodizio }
    | { tipo: 'ilha'; documento: DocumentoIlha }
  )

/**
 * Painel modal de pré-visualização do PDF, compartilhado pelo rodízio e pela
 * Ilha. É carregado de forma lazy pela página do editor: o
 * `@react-pdf/renderer` só entra no navegador quando o painel abre. Reaproveita
 * `PreviewActions` e o `PDFViewer`; o resumo chega pronto via `summary`.
 */
export function PreviewPanel(props: PreviewPanelProps) {
  const { aberto, onFechar, titulo, eyebrow, summary, tipo, documento } = props
  const fecharRef = useRef<HTMLButtonElement>(null)
  const painelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!aberto) return
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const frame = window.requestAnimationFrame(() => fecharRef.current?.focus())

    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        onFechar()
        return
      }
      if (evento.key !== 'Tab' || !painelRef.current) return
      const focaveis = Array.from(
        painelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])',
        ),
      )
      const primeiro = focaveis[0]
      const ultimo = focaveis[focaveis.length - 1]
      if (!primeiro || !ultimo) return
      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault()
        ultimo.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primeiro.focus()
      }
    }

    window.addEventListener('keydown', aoTeclar)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('keydown', aoTeclar)
      document.body.style.overflow = overflowAnterior
    }
  }, [aberto, onFechar])

  if (!aberto) return null

  const documentoColorido =
    tipo === 'rodizio' ? (
      <OrcamentoPDF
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

  const documentoPretoBranco =
    tipo === 'rodizio' ? (
      <OrcamentoPDFPrint
        orcamento={documento.orcamento}
        totais={documento.totais}
        validadeISO={documento.validadeISO}
        config={documento.config}
      />
    ) : (
      <OrcamentoIlhaPDFPrint
        orcamento={documento.orcamento}
        totais={documento.totais}
        validadeISO={documento.validadeISO}
        config={documento.config}
      />
    )

  return (
    <div className={styles.overlay} role="presentation" onClick={onFechar}>
      <div
        ref={painelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label={`Pré-visualização do orçamento — ${titulo}`}
        onClick={(evento) => evento.stopPropagation()}
      >
        <header className={styles.header}>
          <div className={styles.headerText}>
            <span className={styles.eyebrow}>{eyebrow}</span>
            <h2 className={styles.title}>{titulo}</h2>
          </div>
          <button
            ref={fecharRef}
            type="button"
            className={styles.close}
            onClick={onFechar}
            aria-label="Fechar preview"
          >
            <IconX size={20} aria-hidden="true" />
          </button>
        </header>

        <div className={styles.body}>
          <div className={styles.summary}>{summary}</div>
          <div className={styles.viewer}>
            <span className={styles.eyebrow}>Pré-visualização do PDF</span>
            <PDFViewer
              style={{ width: '100%', height: '100%', border: 'none', borderRadius: '8px' }}
              showToolbar={false}
            >
              {documentoColorido}
            </PDFViewer>
          </div>
        </div>

        <footer className={styles.footer}>
          <PreviewActions
            salvo={props.salvo}
            salvando={props.salvando}
            erroSalvar={props.erroSalvar}
            onSalvar={props.onSalvar}
            fileName={props.fileName}
            whatsappLink={props.whatsappLink}
            downloadBloqueado={props.downloadBloqueado}
            avisoDownload={props.avisoDownload}
            documentoColor={documentoColorido}
            documentoPrint={documentoPretoBranco}
          />
        </footer>
      </div>
    </div>
  )
}
