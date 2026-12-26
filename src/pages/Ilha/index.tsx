import { lazy, Suspense, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { OrcamentoToolbar } from '@/components/OrcamentoToolbar'
import { useIlha } from '@/hooks/useIlha'
import { useIlhaAcoes } from '@/hooks/useIlhaAcoes'
import { useDownloadOrcamento } from '@/hooks/useDownloadOrcamento'
import { IlhaCamposBasicos } from './CamposBasicos'
import { IlhaCatalogo } from './Catalogo'
import { IlhaResumo } from './Resumo'
import { IlhaPreviewResumo } from './PreviewResumo'
import styles from './styles.module.scss'

// O painel puxa `@react-pdf/renderer`; fica num chunk próprio, carregado só
// quando o atendente abre o preview.
const PreviewPanel = lazy(() =>
  import('@/components/PreviewPanel').then((modulo) => ({ default: modulo.PreviewPanel })),
)

/**
 * Editor do tipo "Ilha de pizzas": montagem item a item com pacotes extras e
 * deslocamento com valor editável. O resumo ao lado recalcula a cada mudança — o total
 * nunca é digitado. Preview e download do PDF acontecem sem sair desta página.
 */
export function Ilha() {
  const { state } = useIlha()
  const acoes = useIlhaAcoes()
  const download = useDownloadOrcamento(acoes.documento, acoes.fileName, !acoes.download.completo)
  const [params, setParams] = useSearchParams()
  const previewAberto = params.get('preview') === '1'

  const alternarPreview = useCallback(() => {
    setParams(
      (atuais) => {
        const proximos = new URLSearchParams(atuais)
        if (proximos.get('preview') === '1') proximos.delete('preview')
        else proximos.set('preview', '1')
        return proximos
      },
      { replace: true },
    )
  }, [setParams])

  const fecharPreview = useCallback(() => {
    setParams(
      (atuais) => {
        const proximos = new URLSearchParams(atuais)
        proximos.delete('preview')
        return proximos
      },
      { replace: true },
    )
  }, [setParams])

  return (
    <div className={styles.editor}>
      <OrcamentoToolbar
        className={styles.toolbarSlot}
        salvo={acoes.salvo}
        salvando={acoes.salvando}
        erroSalvar={acoes.erroSalvar}
        onSalvar={acoes.onSalvar}
        whatsappLink={acoes.whatsappLink}
        previewAberto={previewAberto}
        onAlternarPreview={alternarPreview}
        downloadBloqueado={!acoes.download.completo}
        avisoDownload={acoes.download.mensagem}
        baixando={download.baixando}
        erroDownload={download.erroDownload}
        onBaixarColorido={() => download.baixar(false)}
        onBaixarPretoBranco={() => download.baixar(true)}
      />

      <div className={styles.main}>
        <IlhaCamposBasicos />
        <IlhaCatalogo />
      </div>
      <aside className={styles.aside}>
        <IlhaResumo />
      </aside>

      {previewAberto ? (
        <Suspense fallback={null}>
          <PreviewPanel
            aberto
            onFechar={fecharPreview}
            tipo="ilha"
            eyebrow="Ilha de pizzas · Pré-visualização"
            titulo={state.cliente.nome || 'Orçamento da Ilha'}
            documento={acoes.documento}
            summary={
              <>
                <IlhaPreviewResumo />
                <IlhaResumo />
              </>
            }
            salvo={acoes.salvo}
            salvando={acoes.salvando}
            erroSalvar={acoes.erroSalvar}
            onSalvar={acoes.onSalvar}
            fileName={acoes.fileName}
            whatsappLink={acoes.whatsappLink}
            downloadBloqueado={!acoes.download.completo}
            avisoDownload={acoes.download.mensagem}
          />
        </Suspense>
      ) : null}
    </div>
  )
}
