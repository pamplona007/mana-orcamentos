import { useMemo, useState } from 'react'
import { IconArrowLeft } from '@tabler/icons-react'
import { Link, useOutletContext } from 'react-router-dom'
import { OrcamentoPDF } from '@/pdf/OrcamentoPDF'
import { OrcamentoPDFPrint } from '@/pdf/OrcamentoPDFPrint'
import { useOrcamento } from '@/hooks/useOrcamento'
import { useConfig } from '@/hooks/useConfig'
import { formatarData } from '@/utils/datas'
import { dataValidade } from '@/utils/validade'
import { assinaturaOrcamento, verificarDownload } from '@/utils/orcamento'
import { condicaoPagamento, mensagemWhatsApp, linkWhatsApp } from '@/utils/whatsapp'
import { salvarOrcamento, type OrcamentoSalvo } from '@/services/orcamentos'
import type { AppShellCtx } from '@/components/AppShell'
import { PreviewActions } from '@/components/PreviewActions'
import { PreviewSummary } from '@/components/PreviewSummary'
import { PreviewPdfViewer } from '@/components/PreviewPdfViewer'
import styles from './styles.module.scss'

export function Preview() {
  const { state, totais, toOrcamento } = useOrcamento()
  const { config } = useConfig()
  const shellCtx = useOutletContext<AppShellCtx | null>()
  const [salvo, setSalvo] = useState<OrcamentoSalvo | null>(null)

  // Fonte única da validade: a data do orçamento + horas da config. É a mesma
  // conta do Histórico, então PDF reemitido e lista nunca discordam.
  const validadeISO = useMemo(
    () => dataValidade(state.criadoEm, config.validade.horas),
    [state.criadoEm, config.validade.horas],
  )

  // O "Salvo" só vale enquanto o snapshot gravado representa o estado atual:
  // qualquer mudança em convidados, desconto, deslocamento, cliente, data etc.
  // invalida o estado e a próxima gravação vira um novo registro.
  const salvoAtual = useMemo(() => {
    if (!salvo) return null
    return assinaturaOrcamento(salvo) === assinaturaOrcamento(state) ? salvo : null
  }, [salvo, state])

  const orcamento = useMemo(() => toOrcamento(salvoAtual?.id), [toOrcamento, salvoAtual?.id])

  const totaisPorPlano = {
    premium: totais.premium,
    livreBebida: totais.livreBebida,
    livreSemBebida: totais.livreSemBebida,
    unidade: totais.unidade,
  }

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
        condicao,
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
    ],
  )

  const whatsappLink = useMemo(
    () => linkWhatsApp(whatsappText, state.cliente.whatsapp),
    [state.cliente.whatsapp, whatsappText],
  )

  // Decisão PAMP-282 #15: nome, data e local são obrigatórios para baixar o
  // PDF. Editar, salvar e enviar no WhatsApp continuam liberados.
  const download = useMemo(
    () => verificarDownload({ cliente: state.cliente, evento: state.evento }),
    [state.cliente, state.evento],
  )

  const fileName = `orcamento-mana-${(state.cliente.nome || 'sem-nome').toLowerCase().replace(/\s+/g, '-')}.pdf`

  const handleSalvar = () => {
    const novo = salvarOrcamento(toOrcamento(salvoAtual?.id), totaisPorPlano)
    setSalvo(novo)
    shellCtx?.showSavedBadge()
  }

  return (
    <div className={styles.wrap}>
      <header className={styles.headerBar}>
        <Link to="/" className={styles.backLink} aria-label="Voltar ao editor">
          <IconArrowLeft size={16} aria-hidden="true" />
          Voltar e ajustar
        </Link>

        <PreviewActions
          salvo={Boolean(salvoAtual)}
          onSalvar={handleSalvar}
          fileName={fileName}
          whatsappLink={whatsappLink}
          downloadBloqueado={!download.completo}
          avisoDownload={download.mensagem}
          documentoColor={
            <OrcamentoPDF
              orcamento={orcamento}
              totais={totaisPorPlano}
              validadeISO={validadeISO}
              config={config}
            />
          }
          documentoPrint={
            <OrcamentoPDFPrint
              orcamento={orcamento}
              totais={totaisPorPlano}
              validadeISO={validadeISO}
              config={config}
            />
          }
        />
      </header>

      <main className={styles.main}>
        <PreviewSummary />
        <PreviewPdfViewer
          orcamento={orcamento}
          totais={totaisPorPlano}
          validadeISO={validadeISO}
          config={config}
        />
      </main>
    </div>
  )
}
