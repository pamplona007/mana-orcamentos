import { useMemo, useRef, useState } from 'react'
import { IconArrowLeft, IconCalendarEvent, IconUser } from '@tabler/icons-react'
import { Link, useOutletContext } from 'react-router-dom'
import { PDFViewer } from '@react-pdf/renderer'
import { OrcamentoIlhaPDF } from '@/pdf/OrcamentoIlhaPDF'
import { OrcamentoIlhaPDFPrint } from '@/pdf/OrcamentoIlhaPDFPrint'
import { useIlha } from '@/hooks/useIlha'
import { useConfig } from '@/hooks/useConfig'
import { useConfigParaPdfIlha } from '@/hooks/useConfigParaPdfIlha'
import { formatarData } from '@/utils/datas'
import { dataValidade } from '@/utils/validade'
import { assinaturaIlha, verificarDownload } from '@/utils/orcamento'
import { condicaoPagamento, mensagemWhatsApp, linkWhatsApp } from '@/utils/whatsapp'
import { formatBRL } from '@/utils/money'
import type { OrcamentoSalvoIlha } from '@/services/orcamentos'
import { useSalvarOrcamento } from '@/hooks/useOrcamentos'
import type { AppShellCtx } from '@/components/AppShell'
import { PreviewActions } from '@/components/PreviewActions'
import { IlhaResumo } from './Resumo'
import styles from './preview.module.scss'

export function IlhaPreview() {
  const { state, totais, toOrcamento } = useIlha()
  const { config } = useConfig()
  const configPdf = useConfigParaPdfIlha(config)
  const shellCtx = useOutletContext<AppShellCtx | null>()
  const salvar = useSalvarOrcamento()
  const [salvo, setSalvo] = useState<OrcamentoSalvoIlha | null>(null)
  const salvandoRef = useRef(false)

  const validadeISO = useMemo(
    () => dataValidade(state.criadoEm, config.validade.horas),
    [state.criadoEm, config.validade.horas],
  )

  const salvoAtual = useMemo(() => {
    if (!salvo) return null
    return assinaturaIlha(salvo) === assinaturaIlha(state) ? salvo : null
  }, [salvo, state])

  const orcamento = useMemo(() => toOrcamento(salvoAtual?.id), [toOrcamento, salvoAtual?.id])

  const condicao = condicaoPagamento(
    state.pagamento,
    config.pdf.adicionais.descontoAvista,
    config.pdf.adicionais.parcelas,
  )

  const whatsappText = useMemo(
    () =>
      mensagemWhatsApp({
        template: config.whatsapp.template,
        nome: state.cliente.nome,
        data: formatarData(state.evento.data),
        cidade: state.evento.cidadeBairro,
        condicao: `${condicao} · total a partir de ${formatBRL(totais.totalAvista)}`,
        empresa: config.empresa.nomeFantasia,
        validadeHoras: config.validade.horas,
      }),
    [
      config.whatsapp.template,
      config.empresa.nomeFantasia,
      config.validade.horas,
      state.cliente.nome,
      state.evento.data,
      state.evento.cidadeBairro,
      condicao,
      totais.totalAvista,
    ],
  )

  const whatsappLink = useMemo(
    () => linkWhatsApp(whatsappText, state.cliente.whatsapp),
    [state.cliente.whatsapp, whatsappText],
  )

  const download = useMemo(
    () => verificarDownload({ cliente: state.cliente, evento: state.evento }),
    [state.cliente, state.evento],
  )

  const fileName = `orcamento-ilha-${(state.cliente.nome || 'sem-nome').toLowerCase().replace(/\s+/g, '-')}.pdf`

  const handleSalvar = () => {
    if (salvandoRef.current) return
    salvandoRef.current = true
    salvar.mutate(
      { ...toOrcamento(salvoAtual?.id), totais },
      {
        onSuccess: (novo) => {
          if (novo.tipo !== 'ilha') return
          setSalvo(novo)
          shellCtx?.showSavedBadge()
        },
        onSettled: () => {
          salvandoRef.current = false
        },
      },
    )
  }

  return (
    <div className={styles.wrap}>
      <header className={styles.headerBar}>
        <Link to="/ilha" className={styles.backLink} aria-label="Voltar ao editor da Ilha">
          <IconArrowLeft size={16} aria-hidden="true" />
          Voltar e ajustar
        </Link>

        <PreviewActions
          salvo={Boolean(salvoAtual)}
          salvando={salvar.isPending}
          erroSalvar={
            salvar.isError
              ? 'Não foi possível salvar o orçamento. Verifique a conexão e tente novamente.'
              : null
          }
          onSalvar={handleSalvar}
          fileName={fileName}
          whatsappLink={whatsappLink}
          downloadBloqueado={!download.completo}
          avisoDownload={download.mensagem}
          documentoColor={
            <OrcamentoIlhaPDF
              orcamento={orcamento}
              totais={totais}
              validadeISO={validadeISO}
              config={configPdf}
            />
          }
          documentoPrint={
            <OrcamentoIlhaPDFPrint
              orcamento={orcamento}
              totais={totais}
              validadeISO={validadeISO}
              config={configPdf}
            />
          }
        />
      </header>

      <main className={styles.main}>
        <section className={styles.card}>
          <span className={styles.cardEyebrow}>Cliente</span>
          <h2 className={styles.cardTitle}>
            <IconUser size={20} aria-hidden="true" />
            {state.cliente.nome || '-'}
          </h2>
          <p className={styles.cardMeta}>{state.cliente.whatsapp || '-'}</p>
        </section>

        <section className={styles.card}>
          <span className={styles.cardEyebrow}>Evento</span>
          <h2 className={styles.cardTitle}>
            <IconCalendarEvent size={20} aria-hidden="true" />
            {state.evento.data ? formatarData(state.evento.data) : '-'}
          </h2>
          <p className={styles.cardMeta}>{state.evento.cidadeBairro || '-'}</p>
          {state.evento.observacoes ? (
            <p className={styles.cardNote}>{state.evento.observacoes}</p>
          ) : null}
        </section>

        <IlhaResumo />

        <section className={styles.cardWide}>
          <span className={styles.cardEyebrow}>Pré-visualização do PDF</span>
          <PDFViewer style={{ width: '100%', height: '70vh', border: 'none' }} showToolbar={false}>
            <OrcamentoIlhaPDF
              orcamento={orcamento}
              totais={totais}
              validadeISO={validadeISO}
              config={configPdf}
            />
          </PDFViewer>
        </section>
      </main>
    </div>
  )
}
