import { lazy, Suspense, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { EditorSection } from '@/components/EditorSection'
import { EditorCliente } from '@/components/EditorCliente'
import { EditorEvento } from '@/components/EditorEvento'
import { EditorConvidados } from '@/components/EditorConvidados'
import { EditorDeslocamento } from '@/components/EditorDeslocamento'
import { EditorDesconto } from '@/components/EditorDesconto'
import { OrcamentoToolbar } from '@/components/OrcamentoToolbar'
import { PreviewSummary } from '@/components/PreviewSummary'
import { useRodizioAcoes } from '@/hooks/useRodizioAcoes'
import { useDownloadOrcamento } from '@/hooks/useDownloadOrcamento'
import { useOrcamento } from '@/hooks/useOrcamento'
import styles from './styles.module.scss'

// O painel puxa `@react-pdf/renderer`; fica num chunk próprio, carregado só
// quando o atendente abre o preview.
const PreviewPanel = lazy(() =>
  import('@/components/PreviewPanel').then((modulo) => ({ default: modulo.PreviewPanel })),
)

export function Editor() {
  const { state } = useOrcamento()
  const acoes = useRodizioAcoes()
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
        <EditorSection title="Cliente e evento" ariaLabel="Dados do cliente">
          <div className={styles.fieldGrid}>
            <EditorCliente />
            <EditorEvento />
          </div>
        </EditorSection>

        <EditorSection title="Convidados" ariaLabel="Convidados">
          <EditorConvidados />
        </EditorSection>

        <EditorSection title="Deslocamento" ariaLabel="Deslocamento">
          <EditorDeslocamento />
        </EditorSection>

        <EditorSection title="Desconto" ariaLabel="Desconto">
          <EditorDesconto />
        </EditorSection>
      </div>

      {previewAberto ? (
        <Suspense fallback={null}>
          <PreviewPanel
            aberto
            onFechar={fecharPreview}
            tipo="rodizio"
            eyebrow="Rodízio em casa · Pré-visualização"
            titulo={state.cliente.nome || 'Orçamento do rodízio'}
            documento={acoes.documento}
            summary={<PreviewSummary />}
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
