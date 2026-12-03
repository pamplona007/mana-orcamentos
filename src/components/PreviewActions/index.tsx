import type { ComponentProps } from 'react'
import { PDFDownloadLink } from '@react-pdf/renderer'
import {
  IconDownload,
  IconBrandWhatsapp,
  IconPrinter,
  IconDeviceFloppy,
} from '@tabler/icons-react'
import styles from './styles.module.scss'

type PdfDocument = ComponentProps<typeof PDFDownloadLink>['document']

type PreviewActionsProps = {
  salvo: boolean
  salvando: boolean
  erroSalvar: string | null
  onSalvar: () => void
  fileName: string
  whatsappLink: string
  documentoColor: PdfDocument
  documentoPrint: PdfDocument
  downloadBloqueado: boolean
  avisoDownload: string | null
}

const AVISO_DOWNLOAD_ID = 'aviso-download-pdf-preview'

export function PreviewActions({
  salvo,
  salvando,
  erroSalvar,
  onSalvar,
  fileName,
  whatsappLink,
  documentoColor,
  documentoPrint,
  downloadBloqueado,
  avisoDownload,
}: PreviewActionsProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.actions}>
        <button
          type="button"
          onClick={onSalvar}
          className={styles.btnSave}
          aria-label="Salvar orçamento no histórico"
          disabled={salvando}
          aria-busy={salvando || undefined}
        >
          <IconDeviceFloppy size={16} aria-hidden="true" />
          {salvando ? 'Salvando…' : salvo ? 'Salvo' : 'Salvar'}
        </button>
        {downloadBloqueado ? (
          <>
            <button
              type="button"
              className={styles.btnDownload}
              disabled
              aria-disabled="true"
              aria-describedby={AVISO_DOWNLOAD_ID}
            >
              <IconDownload size={16} aria-hidden="true" />
              Baixar PDF
            </button>
            <button
              type="button"
              className={styles.btnPrint}
              disabled
              aria-disabled="true"
              aria-describedby={AVISO_DOWNLOAD_ID}
            >
              <IconPrinter size={16} aria-hidden="true" />
              PDF preto e branco
            </button>
          </>
        ) : (
          <>
            <PDFDownloadLink
              document={documentoColor}
              fileName={fileName}
              className={styles.btnDownload}
            >
              {({ loading }) =>
                loading ? (
                  <>
                    <IconDownload size={16} aria-hidden="true" />
                    Gerando…
                  </>
                ) : (
                  <>
                    <IconDownload size={16} aria-hidden="true" />
                    Baixar PDF
                  </>
                )
              }
            </PDFDownloadLink>
            <PDFDownloadLink
              document={documentoPrint}
              fileName={fileName.replace('.pdf', '-pb.pdf')}
              className={styles.btnPrint}
            >
              {({ loading }) =>
                loading ? (
                  <>
                    <IconPrinter size={16} aria-hidden="true" />
                    Gerando…
                  </>
                ) : (
                  <>
                    <IconPrinter size={16} aria-hidden="true" />
                    PDF preto e branco
                  </>
                )
              }
            </PDFDownloadLink>
          </>
        )}
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.btnWhatsapp}
        >
          <IconBrandWhatsapp size={16} aria-hidden="true" />
          Enviar no WhatsApp
        </a>
      </div>
      {downloadBloqueado && avisoDownload ? (
        <p id={AVISO_DOWNLOAD_ID} role="status" className={styles.aviso}>
          {avisoDownload}
        </p>
      ) : null}
      {erroSalvar ? (
        <p role="alert" className={styles.aviso}>
          {erroSalvar}
        </p>
      ) : null}
    </div>
  )
}
