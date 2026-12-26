import type {
  Deslocamento,
  IlhaItemId,
  IlhaPacoteId,
  IlhaPayload,
} from '@/types/orcamento'
import type { ConfigPdfIlha } from '@/types/config'
import lanchinhosImg from '@/pdf/assets/pacotes/lanchinhos-mana.jpg'
import acaiEssencialImg from '@/pdf/assets/pacotes/acai-rodizio-essencial.jpg'
import acaiPremiumImg from '@/pdf/assets/pacotes/acai-rodizio-premium.jpg'

export type GrupoIlha = 'principais' | 'bebidas' | 'equipe' | 'deslocamento'

export type IlhaItemDef = {
  id: IlhaItemId
  rotulo: string
  descricao: string
  unidade: string
  grupo: GrupoIlha
}

/** Catálogo de itens do tipo Ilha de pizzas (rótulos e ordem de exibição). */
export const ITENS_ILHA: readonly IlhaItemDef[] = [
  {
    id: 'pizza',
    rotulo: 'Pizza',
    descricao: 'Napolitana, assada na hora.',
    unidade: 'unidade',
    grupo: 'principais',
  },
  {
    id: 'bebidaLivre',
    rotulo: 'Bebida livre',
    descricao: 'Refrigerante, suco e água à vontade.',
    unidade: 'convidado',
    grupo: 'principais',
  },
  {
    id: 'entrada',
    rotulo: 'Entrada de salgados e batata frita',
    descricao: '2 centos de salgados + 4 kg de batata.',
    unidade: 'kit',
    grupo: 'principais',
  },
  {
    id: 'barraca50',
    rotulo: 'Barraca de açaí — até 50 pessoas',
    descricao: 'Atende eventos de até 50 pessoas.',
    unidade: 'barraca',
    grupo: 'principais',
  },
  {
    id: 'barraca80',
    rotulo: 'Barraca de açaí — até 80 pessoas',
    descricao: 'Atende eventos de até 80 pessoas.',
    unidade: 'barraca',
    grupo: 'principais',
  },
  {
    id: 'barraca120',
    rotulo: 'Barraca de açaí — até 120 pessoas',
    descricao: 'Atende eventos de até 120 pessoas.',
    unidade: 'barraca',
    grupo: 'principais',
  },
  {
    id: 'refrigerante',
    rotulo: 'Refrigerante 2 L',
    descricao: 'Garrafa de 2 litros.',
    unidade: 'garrafa',
    grupo: 'bebidas',
  },
  {
    id: 'suco',
    rotulo: 'Suco natural 2 L',
    descricao: 'Jarra de 2 litros.',
    unidade: 'jarra',
    grupo: 'bebidas',
  },
  {
    id: 'pizzaiolo',
    rotulo: 'Pizzaiolo',
    descricao: 'Profissional dedicado ao forno.',
    unidade: 'profissional',
    grupo: 'equipe',
  },
  {
    id: 'ajudante',
    rotulo: 'Ajudante',
    descricao: 'Apoio de cozinha e salão.',
    unidade: 'profissional',
    grupo: 'equipe',
  },
  {
    id: 'garcom',
    rotulo: 'Garçom',
    descricao: 'Serviço de salão durante o evento.',
    unidade: 'profissional',
    grupo: 'equipe',
  },
] as const

export type IlhaPacoteDef = {
  id: IlhaPacoteId
  rotulo: string
  descricao: string
  composicao: readonly string[]
  imagem: string
}

/** Pacotes extras de preço fechado, com as artes temporárias do cliente. */
export const PACOTES_ILHA: readonly IlhaPacoteDef[] = [
  {
    id: 'lanchinhos',
    rotulo: 'Lanchinhos Maná',
    descricao: 'Um profissional incluso. Serve como recepção do evento.',
    composicao: [
      '30 porções de 6 unidades de salgados fritos',
      '30 porções de batata frita com cheddar e bacon',
      '30 mini hot-dog',
      '40 porções de pipocas',
      '40 churros espanhóis com doce de leite',
      '1 profissional',
    ],
    imagem: lanchinhosImg,
  },
  {
    id: 'acaiEssencial',
    rotulo: 'Maná Açaí Rodízio — Essencial',
    descricao: 'Serve de 40 a 50 pessoas.',
    composicao: ['5 L de açaí', '5 mix', '1 fruta', '2 coberturas'],
    imagem: acaiEssencialImg,
  },
  {
    id: 'acaiPremium',
    rotulo: 'Maná Açaí Rodízio — Premium',
    descricao: 'Serve de 60 a 80 pessoas.',
    composicao: ['10 L de açaí', '6 mix', '2 frutas', '3 coberturas'],
    imagem: acaiPremiumImg,
  },
] as const

export type IlhaRegiaoDef = {
  id: keyof ConfigPdfIlha['deslocamento']
  rotulo: string
  descricao: string
}

/** Regiões da tabela de referência do catálogo no PDF. O valor cobrado é digitado em cada orçamento. */
export const REGIOES_ILHA: readonly IlhaRegiaoDef[] = [
  { id: 'fortaleza', rotulo: 'Fortaleza / Messejana', descricao: 'Cobrado uma vez por evento.' },
  { id: 'eusebio', rotulo: 'Eusébio / Caucaia', descricao: 'Cobrado uma vez por evento.' },
] as const

export const ILHA_VAZIA: IlhaPayload = {
  itens: {
    pizza: 0,
    bebidaLivre: 0,
    entrada: 0,
    barraca50: 0,
    barraca80: 0,
    barraca120: 0,
    refrigerante: 0,
    suco: 0,
    pizzaiolo: 0,
    ajudante: 0,
    garcom: 0,
  },
  pacotes: {
    lanchinhos: 0,
    acaiEssencial: 0,
    acaiPremium: 0,
  },
  deslocamento: { ativo: false, valor: 0 },
}

export function itensPorGrupo(grupo: GrupoIlha): readonly IlhaItemDef[] {
  return ITENS_ILHA.filter((item) => item.grupo === grupo)
}

/**
 * Preço unitário configurado de um item. A "bebida livre" tem um preço por
 * convidado próprio (e um piso em reais), então não usa a chave do id direto.
 */
export function precoItemIlha(
  id: IlhaItemId,
  precos: ConfigPdfIlha['itens'],
): number {
  if (id === 'bebidaLivre') return precos.bebidaLivrePorConvidado
  return precos[id]
}

export function pacotePorId(id: IlhaPacoteId): IlhaPacoteDef {
  const pacote = PACOTES_ILHA.find((p) => p.id === id)
  if (!pacote) throw new Error(`Pacote de Ilha desconhecido: ${id}`)
  return pacote
}


/** Documentos antigos guardavam só a região: o valor vem da cobrança congelada no salvamento. */
function lerDeslocamento(obj: Record<string, unknown>, cobradoNoSalvamento: number): Deslocamento {
  const atual = obj.deslocamento
  if (typeof atual === 'object' && atual !== null) {
    const { ativo, valor } = atual as Record<string, unknown>
    return {
      ativo: ativo === true,
      valor: typeof valor === 'number' && Number.isFinite(valor) ? Math.max(0, valor) : 0,
    }
  }
  const valorLegado = Number.isFinite(cobradoNoSalvamento) ? Math.max(0, cobradoNoSalvamento) : 0
  return { ativo: valorLegado > 0, valor: valorLegado }
}

/**
 * Normaliza um payload de Ilha vindo de documento antigo/parcial: preenche
 * quantidades ausentes com zero e lê o deslocamento. Nunca lança — o histórico
 * não pode quebrar por dado velho.
 */
export function normalizarIlha(bruto: unknown, cobradoNoSalvamento = 0): IlhaPayload {
  const base: IlhaPayload = {
    itens: { ...ILHA_VAZIA.itens },
    pacotes: { ...ILHA_VAZIA.pacotes },
    deslocamento: { ...ILHA_VAZIA.deslocamento },
  }
  if (typeof bruto !== 'object' || bruto === null) return base
  const obj = bruto as Record<string, unknown>

  if (typeof obj.itens === 'object' && obj.itens !== null) {
    const itens = obj.itens as Record<string, unknown>
    for (const id of Object.keys(base.itens) as IlhaItemId[]) {
      const valor = itens[id]
      if (typeof valor === 'number' && Number.isFinite(valor)) {
        base.itens[id] = Math.max(0, valor)
      }
    }
  }
  if (typeof obj.pacotes === 'object' && obj.pacotes !== null) {
    const pacotes = obj.pacotes as Record<string, unknown>
    for (const id of Object.keys(base.pacotes) as IlhaPacoteId[]) {
      const valor = pacotes[id]
      if (typeof valor === 'number' && Number.isFinite(valor)) {
        base.pacotes[id] = Math.max(0, valor)
      }
    }
  }
  base.deslocamento = lerDeslocamento(obj, cobradoNoSalvamento)
  return base
}
