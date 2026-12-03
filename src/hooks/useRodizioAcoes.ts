import { useMemo, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useOrcamento } from '@/hooks/useOrcamento'
import { useConfig } from '@/hooks/useConfig'
import { useSalvarOrcamento } from '@/hooks/useOrcamentos'
import { dataValidade } from '@/utils/validade'
import {
  assinaturaOrcamento,
  verificarDownload,
  type DisponibilidadeDownload,
} from '@/utils/orcamento'
import { condicaoPagamento, mensagemWhatsApp, linkWhatsApp } from '@/utils/whatsapp'
import { formatarData } from '@/utils/datas'
import type { OrcamentoSalvoRodizio } from '@/services/orcamentos'
import type { AppShellCtx } from '@/components/AppShell'
import type { Config } from '@/types/config'
import type { OrcamentoRodizio, TotaisPorPlano } from '@/types/orcamento'

export type DocumentoRodizio = {
  tipo: 'rodizio'
  orcamento: OrcamentoRodizio
  totais: TotaisPorPlano
  validadeISO: string
  config: Config
}

export type AcoesOrcamento = {
  salvo: boolean
  salvando: boolean
  erroSalvar: string | null
  onSalvar: () => void
  whatsappLink: string
  fileName: string
  download: DisponibilidadeDownload
  documento: DocumentoRodizio
}

/**
 * Reúne as ações comuns do orçamento do rodízio (salvar no histórico, link do
 * WhatsApp, campos obrigatórios do PDF). É a fonte única usada tanto pela
 * página única do editor quanto pelo painel de preview — evitar duas cópias da
 * lógica de salvar/validade/WhatsApp foi o motivo de extrair este hook.
 */
export function useRodizioAcoes(): AcoesOrcamento {
  const { state, totais, toOrcamento } = useOrcamento()
  const { config } = useConfig()
  const shellCtx = useOutletContext<AppShellCtx | null>()
  const salvar = useSalvarOrcamento()
  const [salvo, setSalvo] = useState<OrcamentoSalvoRodizio | null>(null)
  // Trava síncrona contra duplo clique: o primeiro save ainda não tem id
  // (geramos um UUID por chamada), então duas chamadas criariam dois documentos.
  const salvandoRef = useRef(false)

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

  const totaisPorPlano = useMemo<TotaisPorPlano>(
    () => ({
      premium: totais.premium,
      livreBebida: totais.livreBebida,
      livreSemBebida: totais.livreSemBebida,
      unidade: totais.unidade,
    }),
    [totais],
  )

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
    if (salvandoRef.current) return
    salvandoRef.current = true
    salvar.mutate(
      { ...toOrcamento(salvoAtual?.id), totais: totaisPorPlano },
      {
        onSuccess: (novo) => {
          if (novo.tipo !== 'rodizio') return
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
    documento: { tipo: 'rodizio', orcamento, totais: totaisPorPlano, validadeISO, config },
  }
}
