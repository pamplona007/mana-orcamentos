import { useMemo, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useIlha } from '@/hooks/useIlha'
import { useConfig } from '@/hooks/useConfig'
import { useConfigParaPdfIlha } from '@/hooks/useConfigParaPdfIlha'
import { useSalvarOrcamento } from '@/hooks/useOrcamentos'
import { dataValidade } from '@/utils/validade'
import { assinaturaIlha, verificarDownload } from '@/utils/orcamento'
import { condicaoPagamento, mensagemWhatsApp, linkWhatsApp } from '@/utils/whatsapp'
import { formatarData } from '@/utils/datas'
import { formatBRL } from '@/utils/money'
import type { OrcamentoSalvoIlha } from '@/services/orcamentos'
import type { AppShellCtx } from '@/components/AppShell'
import type { Config } from '@/types/config'
import type { OrcamentoIlha, TotaisIlha } from '@/types/orcamento'
import type { AcoesOrcamento } from '@/hooks/useRodizioAcoes'

export type DocumentoIlha = {
  tipo: 'ilha'
  orcamento: OrcamentoIlha
  totais: TotaisIlha
  validadeISO: string
  config: Config
}

export type AcoesIlha = Omit<AcoesOrcamento, 'documento'> & { documento: DocumentoIlha }

/** Mesma fonte única do rodízio, para o orçamento da Ilha de pizzas. */
export function useIlhaAcoes(): AcoesIlha {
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

  return {
    salvo: Boolean(salvoAtual),
    salvando: salvar.isPending,
    erroSalvar: salvar.isError
      ? 'Não foi possível salvar o orçamento. Verifique a conexão e tente novamente.'
      : null,
    onSalvar: handleSalvar,
    whatsappLink,
    fileName,
    download,
    documento: { tipo: 'ilha', orcamento, totais, validadeISO, config: configPdf },
  }
}
