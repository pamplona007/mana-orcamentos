import {
  IconBrandWhatsapp,
  IconDeviceFloppy,
  IconDownload,
  IconEye,
  IconEyeOff,
  IconPrinter,
} from '@tabler/icons-react'
import styles from './styles.module.scss'

export type Baixando = 'colorido' | 'preto-branco' | null

type OrcamentoToolbarProps = {
  className?: string
  salvo: boolean
  salvando: boolean
  erroSalvar: string | null
  onSalvar: () => void
  whatsappLink: string
  previewAberto: boolean
  onAlternarPreview: () => void
  downloadBloqueado: boolean
  avisoDownload: string | null
  baixando: Baixando
  erroDownload: string | null
  onBaixarColorido: () => void
  onBaixarPretoBranco: () => void
}

const AVISO_DOWNLOAD_ID = 'aviso-download-pdf-toolbar'

/**
 * Barra de ações da página única do orçamento: salvar, WhatsApp, abrir o
 * preview e baixar o PDF sem sair do editor. Os documentos do PDF não são
 * importados aqui — o download carrega o renderer sob demanda no clique.
 */
export function OrcamentoToolbar({
  className,
  salvo,
  salvando,
  erroSalvar,
  onSalvar,
  whatsappLink,
  previewAberto,
  onAlternarPreview,
  downloadBloqueado,
  avisoDownload,
  baixando,
  erroDownload,
  onBaixarColorido,
  onBaixarPretoBranco,
}: OrcamentoToolbarProps) {
  const ocupado = baixando !== null

  return (
    <div className={`${styles.toolbar} ${className ?? ''}`}>
      <div className={styles.actions}>
        <button
          type="button"
          onClick={onAlternarPreview}
          className={styles.btnPreview}
          aria-pressed={previewAberto}
          aria-label={previewAberto ? 'Fechar preview' : 'Abrir preview'}
        >
          {previewAberto ? (
            <IconEyeOff size={16} aria-hidden="true" />
          ) : (
            <IconEye size={16} aria-hidden="true" />
          )}
          <span className={styles.label}>
            {previewAberto ? 'Fechar preview' : 'Abrir preview'}
          </span>
        </button>

        <button
          type="button"
          onClick={onSalvar}
          className={styles.btnSave}
          aria-label="Salvar orçamento no histórico"
          disabled={salvando}
          aria-busy={salvando || undefined}
        >
          <IconDeviceFloppy size={16} aria-hidden="true" />
          <span className={styles.label}>
            {salvando ? 'Salvando…' : salvo ? 'Salvo' : 'Salvar'}
          </span>
        </button>

        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.btnWhatsapp}
          aria-label="Enviar no WhatsApp"
        >
          <IconBrandWhatsapp size={16} aria-hidden="true" />
          <span className={styles.label}>Enviar no WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={onBaixarColorido}
          className={styles.btnDownload}
          disabled={downloadBloqueado || ocupado}
          aria-disabled={downloadBloqueado || ocupado || undefined}
          aria-describedby={downloadBloqueado ? AVISO_DOWNLOAD_ID : undefined}
          aria-label="Baixar PDF"
          aria-busy={baixando === 'colorido' || undefined}
        >
          <IconDownload size={16} aria-hidden="true" />
          <span className={styles.label}>
            {baixando === 'colorido' ? 'Gerando…' : 'Baixar PDF'}
          </span>
        </button>
        <button
          type="button"
          onClick={onBaixarPretoBranco}
          className={styles.btnPrint}
          disabled={downloadBloqueado || ocupado}
          aria-disabled={downloadBloqueado || ocupado || undefined}
          aria-describedby={downloadBloqueado ? AVISO_DOWNLOAD_ID : undefined}
          aria-label="PDF preto e branco"
          aria-busy={baixando === 'preto-branco' || undefined}
        >
          <IconPrinter size={16} aria-hidden="true" />
          <span className={styles.label}>
            {baixando === 'preto-branco' ? 'Gerando…' : 'PDF preto e branco'}
          </span>
        </button>
      </div>

      {downloadBloqueado && avisoDownload ? (
        <p id={AVISO_DOWNLOAD_ID} role="status" className={styles.aviso}>
          {avisoDownload}
        </p>
      ) : null}
      {erroDownload ? (
        <p role="alert" className={styles.aviso}>
          {erroDownload}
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
