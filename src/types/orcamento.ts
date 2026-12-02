export type TipoOrcamento = 'rodizio' | 'ilha'

export type PlanoId = 'premium' | 'livre-bebida' | 'livre-sem-bebida' | 'unidade';

export type Convidado = {
  adultos: number;
  criancas0a4: number;
  criancas5a9: number;
};

export type Evento = {
  data: string;
  cidadeBairro: string;
  observacoes: string;
};

export type Pagamento = 'pix' | 'parcelado';

export type Desconto = {
  tipo: 'nenhum' | 'percentual' | 'absoluto'
  valor: number
}

export type Deslocamento = {
  ativo: boolean;
  valor: number;
};

export type Cliente = {
  nome: string;
  whatsapp: string;
};

/**
 * Campos comuns aos dois tipos de orçamento. O `tipo` é o discriminante que
 * separa o payload e os totais de cada modalidade.
 */
export type OrcamentoBase = {
  id: string;
  criadoEm: string;
  tipo: TipoOrcamento;
  cliente: Cliente;
  evento: Evento;
  pagamento: Pagamento;
  desconto: Desconto;
};

export type OrcamentoRodizio = OrcamentoBase & {
  tipo: 'rodizio';
  convidados: Convidado;
  deslocamento: Deslocamento;
};

/* ── Ilha de pizzas ─────────────────────────────────────────────────────── */

export type IlhaItemId =
  | 'pizza'
  | 'bebidaLivre'
  | 'entrada'
  | 'barraca50'
  | 'barraca80'
  | 'barraca120'
  | 'refrigerante'
  | 'suco'
  | 'pizzaiolo'
  | 'ajudante'
  | 'garcom';

export type IlhaPacoteId = 'lanchinhos' | 'acaiEssencial' | 'acaiPremium';

export type IlhaRegiaoDeslocamento = 'nenhuma' | 'fortaleza' | 'eusebio';

/**
 * Quantidade escolhida de cada item/pacote. O objeto é completo (todas as
 * chaves) para o editor nunca lidar com `undefined`; a leitura de documentos
 * antigos preenche o que faltar com zero.
 */
export type IlhaPayload = {
  itens: Record<IlhaItemId, number>;
  pacotes: Record<IlhaPacoteId, number>;
  regiaoDeslocamento: IlhaRegiaoDeslocamento;
};

/** Estado completo do editor da Ilha (campos comuns + payload por item). */
export type IlhaState = {
  criadoEm: string;
  cliente: Cliente;
  evento: Evento;
  pagamento: Pagamento;
  desconto: Desconto;
  ilha: IlhaPayload;
};

export type OrcamentoIlha = OrcamentoBase & {
  tipo: 'ilha';
  ilha: IlhaPayload;
};

export type Orcamento = OrcamentoRodizio | OrcamentoIlha;

/** Estado do editor do rodízio (mantido como estava antes do discriminante). */
export type LoadableState = {
  criadoEm: string;
  cliente: Cliente;
  evento: Evento;
  convidados: Convidado;
  pagamento: Pagamento;
  desconto: Desconto;
  deslocamento: Deslocamento;
};

export type State = LoadableState;

export type Totais = {
  adultosEquivalentes: number;
  pizzas: number;
  subtotal: number;
  deslocamento: number;
  descontoAplicado: number;
  total: number;
  totalParcelado: number;
  totalAvista: number;
  parcela10x: number;
  /** Última parcela, que absorve a diferença de arredondamento do total. */
  ultimaParcela: number;
  precoPessoaUsado: number;
};

export type TotaisPorPlano = {
  premium: Totais;
  livreBebida: Totais;
  livreSemBebida: Totais;
  unidade: Totais;
};

/** Linha da tabela de itens/pacotes da Ilha. */
export type TotaisIlhaItem = {
  rotulo: string;
  quantidade: number;
  valorUnitario: number;
  total: number;
};

export type TotaisIlha = {
  /** Linhas dos itens escolhidos (sem os pacotes extras). */
  itens: TotaisIlhaItem[];
  /** Linhas dos pacotes extras contratados (detalhados na página própria do PDF). */
  pacotes: TotaisIlhaItem[];
  subtotal: number;
  deslocamento: number;
  descontoAplicado: number;
  total: number;
  totalAvista: number;
  totalParcelado: number;
  parcela10x: number;
  ultimaParcela: number;
};

export type MensagemWhatsApp = {
  texto: string;
  url: string;
};
