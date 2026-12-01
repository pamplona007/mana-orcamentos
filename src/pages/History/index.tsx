import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { OrcamentoSalvo } from '@/services/orcamentos'
import { useDuplicarOrcamento, useOrcamentos, useRemoverOrcamento } from '@/hooks/useOrcamentos'
import { useOrcamento } from '@/hooks/useOrcamento'
import { useConfig } from '@/hooks/useConfig'
import { formatBRL } from '@/utils/money'
import { formatarData, formatarMes } from '@/utils/datas'
import { condicaoPagamento, mensagemWhatsApp, linkWhatsApp } from '@/utils/whatsapp'
import { HistoryHeader } from '@/components/HistoryHeader'
import { HistoryItem } from '@/components/HistoryItem'
import { HistoryEmpty } from '@/components/HistoryEmpty'
import styles from './styles.module.scss'

export function History() {
  const navigate = useNavigate()
  const { load } = useOrcamento()
  const { config } = useConfig()
  const [busca, setBusca] = useState('')
  const { data: lista = [], isLoading, isError } = useOrcamentos()
  const duplicar = useDuplicarOrcamento()
  const remover = useRemoverOrcamento()
  // Travas síncronas: desabilitar o botão depende de re-render, e dois cliques
  // no mesmo tick criariam duas cópias ou duas exclusões.
  const duplicandoRef = useRef(false)
  const removendoRef = useRef(false)

  const grupos = useMemo(() => {
    const filtrado = busca.trim()
      ? lista.filter((o) => o.cliente.nome.toLowerCase().includes(busca.toLowerCase()))
      : lista
    const porMes = new Map<string, OrcamentoSalvo[]>()
    for (const o of filtrado) {
      const chave = formatarMes(o.criadoEm)
      const grupo = porMes.get(chave)
      if (grupo) grupo.push(o)
      else porMes.set(chave, [o])
    }
    return Array.from(porMes.entries())
  }, [lista, busca])

  const handleAbrir = (o: OrcamentoSalvo) => {
    load({
      criadoEm: o.criadoEm,
      cliente: o.cliente,
      evento: o.evento,
      convidados: o.convidados,
      pagamento: o.pagamento,
      desconto: o.desconto,
      deslocamento: o.deslocamento,
    })
    navigate('/preview')
  }

  const handleDuplicar = (id: string) => {
    if (duplicandoRef.current) return
    duplicandoRef.current = true
    duplicar.mutate(id, {
      onSettled: () => {
        duplicandoRef.current = false
      },
    })
  }

  const handleRemover = (id: string, nome: string) => {
    if (removendoRef.current) return
    if (window.confirm(`Excluir o orçamento de ${nome}? Essa ação não pode ser desfeita.`)) {
      removendoRef.current = true
      remover.mutate(id, {
        onSettled: () => {
          removendoRef.current = false
        },
      })
    }
  }

  const handleEnviarWhatsApp = (o: OrcamentoSalvo) => {
    const total = o.totais.livreSemBebida.totalAvista
    const condicao = condicaoPagamento(
      o.pagamento,
      config.pdf.adicionais.descontoAvista,
      config.pdf.adicionais.parcelas,
    )
    const texto = mensagemWhatsApp({
      template: config.whatsapp.template,
      nome: o.cliente.nome,
      empresa: config.empresa.nomeFantasia,
      data: o.evento.data ? formatarData(o.evento.data) : '',
      cidade: o.evento.cidadeBairro,
      condicao: `${condicao} · total a partir de ${formatBRL(total)}`,
      validadeHoras: config.validade.horas,
    })
    window.open(linkWhatsApp(texto, o.cliente.whatsapp), '_blank', 'noopener,noreferrer')
  }

  if (isLoading) {
    return (
      <p role="status" className={styles.noResults}>
        Carregando histórico…
      </p>
    )
  }

  if (isError) {
    return (
      <p role="alert" className={styles.noResults}>
        Não foi possível carregar o histórico. Tente novamente.
      </p>
    )
  }

  if (lista.length === 0) return <HistoryEmpty />

  return (
    <div className={styles.wrap}>
      <HistoryHeader total={lista.length} busca={busca} onBuscaChange={setBusca} />

      {duplicar.isError || remover.isError ? (
        <p role="alert" className={styles.noResults}>
          Não foi possível concluir a ação. Verifique a conexão e tente novamente.
        </p>
      ) : null}

      {grupos.length === 0 && (
        <p className={styles.noResults}>Nenhum resultado para &quot;{busca}&quot;.</p>
      )}

      {grupos.map(([mes, items]) => (
        <section key={mes} className={styles.group}>
          <h2 className={styles.groupTitle}>{mes}</h2>
          <ul className={styles.list}>
            {items.map((o) => (
              <HistoryItem
                key={o.id}
                orcamento={o}
                validadeHoras={config.validade.horas}
                onAbrir={handleAbrir}
                onEnviarWhatsApp={handleEnviarWhatsApp}
                duplicarPendente={duplicar.isPending}
                removerPendente={remover.isPending}
                onDuplicar={handleDuplicar}
                onRemover={handleRemover}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
