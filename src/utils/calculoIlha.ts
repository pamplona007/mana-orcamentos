import type { Desconto, IlhaPayload, TotaisIlha, TotaisIlhaItem } from '@/types/orcamento'
import type { ConfigPdfIlha } from '@/types/config'
import { DESCONTO_AVISTA, PARCELAS } from '@/services/precos'
import { ITENS_ILHA, PACOTES_ILHA, precoItemIlha } from '@/services/ilha'
import { applyDescontoAvista, distribuirParcelas } from './money'

export type OpcoesCalculoIlha = {
  precos: ConfigPdfIlha
  descontoAvista?: number
  parcelas?: number
}

const GRUPOS_VISIVEIS = new Set(['principais', 'bebidas', 'equipe'])

function linha(
  rotulo: string,
  quantidade: number,
  valorUnitario: number,
  total: number,
): TotaisIlhaItem {
  return { rotulo, quantidade, valorUnitario, total }
}

function valorDeslocamento(ilha: IlhaPayload, precos: ConfigPdfIlha): number {
  if (ilha.regiaoDeslocamento === 'fortaleza') return precos.deslocamento.fortaleza
  if (ilha.regiaoDeslocamento === 'eusebio') return precos.deslocamento.eusebio
  return 0
}

function totalBebidaLivre(
  quantidade: number,
  precos: ConfigPdfIlha['itens'],
): number {
  if (quantidade <= 0) return 0
  const convidados = Math.max(quantidade, precos.bebidaLivreMinimoConvidados)
  const bruto = convidados * precos.bebidaLivrePorConvidado
  return Math.max(precos.bebidaLivreMinimo, bruto)
}

function calcularDesconto(base: number, desconto: Desconto): number {
  if (desconto.tipo === 'nenhum' || desconto.valor <= 0) return 0
  if (desconto.tipo === 'percentual') {
    const pct = Math.min(100, Math.max(0, desconto.valor))
    return Math.round(base * (pct / 100) * 100) / 100
  }
  return Math.min(base, Math.max(0, desconto.valor))
}

/**
 * Motor do tipo "Ilha de pizzas". Puro e independente do motor do rodízio:
 * tabela de itens + pacotes (soma de quantidade × valor unitário) e o
 * deslocamento por região, cobrado uma vez, entrando antes do desconto. À vista
 * usa a mesma regra global (desconto sobre o total) e o parcelamento 10x.
 */
export function calcularTotaisIlha(
  ilha: IlhaPayload,
  desconto: Desconto,
  opts: OpcoesCalculoIlha,
): TotaisIlha {
  const { precos } = opts
  const linhasItens: TotaisIlhaItem[] = []
  const linhasPacotes: TotaisIlhaItem[] = []

  for (const item of ITENS_ILHA) {
    if (!GRUPOS_VISIVEIS.has(item.grupo)) continue
    const quantidade = Math.max(0, ilha.itens[item.id] ?? 0)
    if (quantidade <= 0) continue

    const valorUnitario = precoItemIlha(item.id, precos.itens)
    const total =
      item.id === 'bebidaLivre'
        ? totalBebidaLivre(quantidade, precos.itens)
        : Math.round(quantidade * valorUnitario * 100) / 100
    linhasItens.push(linha(item.rotulo, quantidade, valorUnitario, total))
  }

  for (const pacote of PACOTES_ILHA) {
    const quantidade = Math.max(0, ilha.pacotes[pacote.id] ?? 0)
    if (quantidade <= 0) continue
    const valorUnitario = precos.pacotes[pacote.id]
    const total = Math.round(quantidade * valorUnitario * 100) / 100
    linhasPacotes.push(linha(pacote.rotulo, quantidade, valorUnitario, total))
  }

  const somar = (lista: TotaisIlhaItem[]) =>
    Math.round(lista.reduce((soma, l) => soma + l.total, 0) * 100) / 100
  const subtotal = Math.round((somar(linhasItens) + somar(linhasPacotes)) * 100) / 100
  const deslocamento = valorDeslocamento(ilha, precos)
  const baseComDeslocamento = Math.round((subtotal + deslocamento) * 100) / 100
  const descontoAplicado = calcularDesconto(baseComDeslocamento, desconto)
  const total = Math.max(0, Math.round((baseComDeslocamento - descontoAplicado) * 100) / 100)
  const totalParcelado = total
  const totalAvista = applyDescontoAvista(total, opts.descontoAvista ?? DESCONTO_AVISTA)
  const { parcela, ultimaParcela } = distribuirParcelas(
    totalParcelado,
    opts.parcelas ?? PARCELAS,
  )

  return {
    itens: linhasItens,
    pacotes: linhasPacotes,
    subtotal,
    deslocamento,
    descontoAplicado,
    total,
    totalAvista,
    totalParcelado,
    parcela10x: parcela,
    ultimaParcela,
  }
}
