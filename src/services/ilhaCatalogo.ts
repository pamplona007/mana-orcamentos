import type { ConfigPdfIlha } from '@/types/config'
import { formatBRL } from '@/utils/money'
import { REGIOES_ILHA, precoItemIlha, type GrupoIlha, type IlhaItemDef } from './ilha'

export const GRUPOS_ILHA: readonly { id: GrupoIlha; titulo: string }[] = [
  { id: 'principais', titulo: 'Itens principais' },
  { id: 'bebidas', titulo: 'Bebidas avulsas' },
  { id: 'equipe', titulo: 'Equipe' },
]

/**
 * Preço da coluna à direita. A bebida livre mostra o valor até o mínimo de convidados,
 * e a regra ao lado explica o adicional. Só as equipes trazem a unidade, porque o preço
 * é por pessoa; nos demais itens a linha já diz o que está sendo cobrado.
 */
export function precoTextoItemIlha(item: IlhaItemDef, precos: ConfigPdfIlha['itens']): string {
  if (item.id === 'bebidaLivre') return formatBRL(precos.bebidaLivreMinimo)
  const preco = formatBRL(precoItemIlha(item.id, precos))
  return item.grupo === 'equipe' ? `${preco} / ${item.unidade}` : preco
}

/** Regra da bebida livre, lida da config: o valor vale até o mínimo de convidados e cada extra paga o adicional. */
export function regraBebidaLivreTexto(precos: ConfigPdfIlha['itens']): string {
  return `Até ${precos.bebidaLivreMinimoConvidados} convidados. Cada convidado a mais: ${formatBRL(precos.bebidaLivrePorConvidado)}.`
}

/** Nota de cobrança do deslocamento, a mesma no catálogo da Ilha e na página do plano 4. */
export const NOTA_DESLOCAMENTO_ILHA = 'Cobrado uma vez por evento, cobrindo todo o serviço.'

/** Regiões cobradas no deslocamento, com o rótulo do catálogo e o valor já formatado. */
export function linhasDeslocamentoIlha(
  deslocamento: ConfigPdfIlha['deslocamento'],
): readonly { rotulo: string; texto: string }[] {
  return REGIOES_ILHA.flatMap((regiao) =>
    regiao.id === 'nenhuma'
      ? []
      : [{ rotulo: regiao.rotulo, texto: formatBRL(deslocamento[regiao.id]) }],
  )
}
