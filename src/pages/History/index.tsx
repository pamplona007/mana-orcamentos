import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { TipoOrcamento } from '@/types/orcamento'
import type { OrcamentoSalvo } from '@/services/orcamentos'
import { useDuplicarOrcamento, useOrcamentos, useRemoverOrcamento } from '@/hooks/useOrcamentos'
import { useOrcamento } from '@/hooks/useOrcamento'
import { useIlha } from '@/hooks/useIlha'
import { useConfig } from '@/hooks/useConfig'
import { formatBRL } from '@/utils/money'
import { formatarData, formatarMes } from '@/utils/datas'
import { condicaoPagamento, mensagemWhatsApp, linkWhatsApp } from '@/utils/whatsapp'
import { totalAvistaDoOrcamento } from '@/utils/historico'
import { HistoryHeader } from '@/components/HistoryHeader'
import { HistoryItem } from '@/components/HistoryItem'
import { HistoryEmpty } from '@/components/HistoryEmpty'
import styles from './styles.module.scss'

type HistoryProps = {
  /** Quando definido, a lista fica restrita a esse tipo (seção da navegação). */
  tipo?: TipoOrcamento
}

type Filtro = 'todos' | TipoOrcamento

const FILTROS: { id: Filtro; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'rodizio', label: 'Rodízio em casa' },
  { id: 'ilha', label: 'Ilha de pizzas' },
]

export function History({ tipo }: HistoryProps = {}) {
  const navigate = useNavigate()
  const { load: loadRodizio } = useOrcamento()
  const { load: loadIlha } = useIlha()
  const { config } = useConfig()
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const { data: lista = [], isLoading, isError } = useOrcamentos()
  const duplicar = useDuplicarOrcamento()
  const remover = useRemoverOrcamento()
  const duplicandoRef = useRef(false)
  const removendoRef = useRef(false)

  const tipoEfetivo: Filtro = tipo ?? filtro

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return lista.filter((o) => {
      if (tipoEfetivo !== 'todos' && o.tipo !== tipoEfetivo) return false
      return termo ? o.cliente.nome.toLowerCase().includes(termo) : true
    })
  }, [lista, busca, tipoEfetivo])

  const grupos = useMemo(() => {
    const porMes = new Map<string, OrcamentoSalvo[]>()
    for (const o of filtrados) {
      const chave = formatarMes(o.criadoEm)
      const grupo = porMes.get(chave)
      if (grupo) grupo.push(o)
      else porMes.set(chave, [o])
    }
    return Array.from(porMes.entries())
  }, [filtrados])

  const handleAbrir = (o: OrcamentoSalvo) => {
    if (o.tipo === 'ilha') {
      loadIlha({
        criadoEm: o.criadoEm,
        cliente: o.cliente,
        evento: o.evento,
        pagamento: o.pagamento,
        desconto: o.desconto,
        ilha: o.ilha,
      })
      navigate('/ilha/preview')
      return
    }
    loadRodizio({
      criadoEm: o.criadoEm,
      cliente: o.cliente,
      evento: o.evento,
      convidados: o.convidados,
      pagamento: o.pagamento,
      desconto: o.desconto,
      deslocamento: o.deslocamento,
    })
    navigate('/rodizio/preview')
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
    const total = totalAvistaDoOrcamento(o)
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

  if (lista.length === 0) return <HistoryEmpty tipo={tipo} />

  return (
    <div className={styles.wrap}>
      <HistoryHeader
        total={filtrados.length}
        busca={busca}
        onBuscaChange={setBusca}
        filtro={tipo ? undefined : tipoEfetivo}
        onFiltroChange={tipo ? undefined : (valor) => setFiltro(valor as Filtro)}
        filtros={tipo ? undefined : FILTROS}
      />

      {duplicar.isError || remover.isError ? (
        <p role="alert" className={styles.noResults}>
          Não foi possível concluir a ação. Verifique a conexão e tente novamente.
        </p>
      ) : null}

      {grupos.length === 0 && (
        <p className={styles.noResults}>
          {busca.trim()
            ? `Nenhum resultado para "${busca}".`
            : 'Nenhum orçamento deste tipo ainda.'}
        </p>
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

/** Variantes prontas para o registro de rotas (URLs por tipo). */
export function HistoryRodizio() {
  return <History tipo="rodizio" />
}

export function HistoryIlha() {
  return <History tipo="ilha" />
}
