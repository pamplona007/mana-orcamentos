import type { Icon } from '@tabler/icons-react';
import {
  IconCrown,
  IconStar,
  IconTarget,
  IconStarFilled,
} from '@tabler/icons-react';
import type { PlanoId } from '@/types/orcamento';
import {
  ADICIONAL_ENTRADA,
  ADICIONAL_SALGADO_EXTRA,
  PIZZAS_POR_CONVIDADO,
  PRECOS_PLANOS,
} from './precos';
import { SABORES_PLACEHOLDER, SABORES_PREMIUM } from './cardapio';

export {
  ADICIONAL_ENTRADA,
  ADICIONAL_SALGADO_EXTRA,
  BATE_LIMITE_HORAS,
  LIMITE_KM_DESLOCAMENTO,
  PARCELAS,
} from './precos';

export type Plano = {
  id: PlanoId;
  numero: 1 | 2 | 3 | 4;
  nome: string;
  tagline: string;
  descricao: string;
  badge?: 'RECOMENDADO' | 'MAIS VANTAJOSO';
  /** Destaque de uso ideal do plano, impresso no PDF. */
  usoIdeal?: string;
  icone: Icon;
  iconeLabel: string;
  cor: 'wine' | 'ochre' | 'rust' | 'cream';
  /** Preço à vista por pessoa, vindo de `config.pdf.precos[plano].parcelado`.
   *  O nome "Parcelado" é legado da chave persistida; o valor é o preço à vista. */
  precoPessoaParcelado: number;
  precoPizzaParcelado?: number;
  pizzasPorPessoa?: number;
  inclusos: readonly string[];
  saboresPremium?: readonly string[];
  destaquesPremium?: readonly { titulo: string; corpo: string }[];
  duracao: string;
};

export const PLANOS: readonly Plano[] = [
  {
    id: 'premium',
    numero: 1,
    nome: 'Premium',
    tagline: 'A verdadeira pizzaria italiana no seu evento',
    descricao:
      'Massa maturada por 12 horas em trigo italiano importado, molho de tomate italiano, assada em pedra de alta temperatura.',
    badge: 'RECOMENDADO',
    usoIdeal: 'ideal para evendos corporativos',
    icone: IconCrown,
    iconeLabel: 'Coroa',
    cor: 'wine',
    precoPessoaParcelado: PRECOS_PLANOS.premium.parcelado,
    inclusos: [
      'Serviço de garçom (pizzas e bebidas)',
      'Bebidas: refrigerante, suco e água',
      '3 horas de serviço livre e ilimitado',
      '1 pizzaiolo dedicado',
      '1 garçom a cada 40 convidados',
      'Luvas, guardanapos e copos descartáveis',
      'Sabores tradicionais, especiais, doces e salgados',
    ],
    saboresPremium: SABORES_PREMIUM,
    destaquesPremium: [
      {
        titulo: 'Trigo italiano importado',
        corpo: 'Mesma farinha das pizzarias de Nápoles, maturada por 12 horas.',
      },
      {
        titulo: 'Muçarela de búfala à escolha',
        corpo: 'Até 3 sabores premium preparados com búfala de verdade.',
      },
      {
        titulo: 'Pizzaiolo exclusivo',
        corpo: 'Pizzas assadas na hora, no seu evento, do início ao fim.',
      },
      {
        titulo: 'Bebidas liberadas',
        corpo: 'Refrigerante, suco e água servidos pelo garçom, sem limite.',
      },
    ],
    duracao: '3 horas',
  },
  {
    id: 'livre-bebida',
    numero: 2,
    nome: 'Rodízio Livre',
    tagline: 'Pizzaria completa sem se preocupar com nada',
    descricao:
      'Estrutura completa de pizzaria no seu evento: pizzas, garçons e bebidas liberadas.',
    usoIdeal: 'ideal para aniversários',
    icone: IconStar,
    iconeLabel: 'Estrela',
    cor: 'ochre',
    precoPessoaParcelado: PRECOS_PLANOS.livreBebida.parcelado,
    inclusos: [
      'Serviço de garçom (pizzas e bebidas)',
      'Bebidas: refrigerante, suco e água',
      '3 horas de serviço livre e ilimitado',
      '1 pizzaiolo',
      '1 garçom a cada 40 convidados',
      'Luvas, guardanapos e copos descartáveis',
      `${SABORES_PLACEHOLDER} sabores tradicionais e especiais (doces e salgados)`,
    ],
    duracao: '3 horas',
  },
  {
    id: 'livre-sem-bebida',
    numero: 3,
    nome: 'Rodízio sem bebida',
    tagline: 'Rodízio completo, você leva as bebidas',
    descricao:
      'Mesma experiência do rodízio livre, sem as bebidas. Ideal quando o evento já tem open bar ou bebidas à parte.',
    icone: IconStarFilled,
    iconeLabel: 'Estrela preenchida',
    cor: 'rust',
    precoPessoaParcelado: PRECOS_PLANOS.livreSemBebida.parcelado,
    inclusos: [
      'Serviço de garçom (pizzas)',
      '3 horas de serviço livre e ilimitado',
      '1 pizzaiolo',
      '1 garçom a cada 40 convidados',
      'Luvas, guardanapos e copos descartáveis',
      `${SABORES_PLACEHOLDER} sabores tradicionais e especiais (doces e salgados)`,
    ],
    duracao: '3 horas',
  },
  {
    id: 'unidade',
    numero: 4,
    nome: 'Pizzas por unidade',
    tagline: 'Self service, você controla a quantidade',
    descricao:
      'Mesa fixa de self service, ideal para eventos com outras comidas ou lista de convidados aberta.',
    usoIdeal:
      'ideal para eventos com outras opções de alimentos, como buffets ou aniversários de 15 anos',
    icone: IconTarget,
    iconeLabel: 'Alvo',
    cor: 'cream',
    precoPessoaParcelado: PRECOS_PLANOS.unidade.parcelado,
    precoPizzaParcelado: PRECOS_PLANOS.unidade.parcelado,
    pizzasPorPessoa: PIZZAS_POR_CONVIDADO,
    inclusos: [
      'Self service: mesa fixa',
      'Luvas e guardanapos',
      `${SABORES_PLACEHOLDER} sabores tradicionais e especiais`,
    ],
    duracao: '3 horas',
  },
] as const;

export const PLANO_POR_ID = Object.fromEntries(
  PLANOS.map((p) => [p.id, p]),
) as Record<PlanoId, Plano>;

export const OPCIONAIS = {
  entrada: {
    label: 'Entrada de salgados + batata frita',
    descricao: '2 centos de salgados + 2 kg de batata',
    valor: ADICIONAL_ENTRADA,
  },
  salgadoExtra: {
    label: 'Cento de salgados adicional',
    valor: ADICIONAL_SALGADO_EXTRA,
  },
  deslocamento: {
    label: 'Deslocamento',
  },
} as const;

/** Texto do toggle de deslocamento, derivado do limite configurado. */
export function descricaoDeslocamento(limiteKm: number): string {
  return `Para eventos acima de ${limiteKm} km do centro de Fortaleza`;
}
