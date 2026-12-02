import type { OrcamentoSalvo } from '@/services/orcamentos'
import type { TipoOrcamento } from '@/types/orcamento'

/** Total à vista do orçamento, respeitando o tipo (cada um tem seus totais). */
export function totalAvistaDoOrcamento(o: OrcamentoSalvo): number {
  return o.tipo === 'ilha' ? o.totais.totalAvista : o.totais.livreSemBebida.totalAvista
}

export const ROTULO_TIPO: Record<TipoOrcamento, string> = {
  rodizio: 'Rodízio em casa',
  ilha: 'Ilha de pizzas',
}
