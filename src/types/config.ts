import {
  ADICIONAL_ENTRADA,
  ADICIONAL_SALGADO_EXTRA,
  LIMITE_KM_DESLOCAMENTO,
  PARCELAS,
  PRECOS_ILHA,
  PRECOS_PLANOS,
} from '@/services/precos'

export type ConfigEmpresa = {
  nomeFantasia: string
  telefone: string
  whatsapp: string
  email: string
  instagram: string
  site: string
  endereco: string
  cnpj: string
  cidade: string
  estado: string
}

export type ConfigValidade = {
  horas: number
}

export type ConfigEditor = {
  convidadosPadrao: {
    adultos: number
    criancas0a4: number
    criancas5a9: number
  }
  pagamentoPadrao: 'pix' | 'parcelado'
  deslocamentoPadrao: {
    ativo: boolean
    valor: number
  }
}

export type ConfigWhatsApp = {
  template: string
}

export type ConfigPdfPrecos = {
  premium: { parcelado: number }
  livreBebida: { parcelado: number }
  livreSemBebida: { parcelado: number }
  unidade: { parcelado: number }
}

export type ConfigPdfAdicionais = {
  entrada: number
  salgadoExtra: number
  parcelas: number
  limiteKmDeslocamento: number
}

export type ConfigPdfCapa = {
  sobreKicker: string
  sobreTitulo: string
  sobreCorpo: string
  promessas: { titulo: string; corpo: string }[]
  contatoRodape: string
}

export type ConfigPdfCardapio = {
  salgadosCustomizados: string[]
  docesCustomizados: string[]
}

/**
 * Imagens dos pacotes do tipo "Ilha de pizzas". Cada chave guarda a URL da
 * imagem enviada pelo cliente (Firebase Storage). Sem chave, o app usa a arte
 * temporária empacotada em `src/pdf/assets/pacotes`.
 */
export type ConfigPdfIlhaImagens = {
  lanchinhos?: string
  acaiEssencial?: string
  acaiPremium?: string
}

/** Preços editáveis do tipo "Ilha de pizzas" (espelha `PRECOS_ILHA`). */
export type ConfigPdfIlha = {
  itens: {
    pizza: number
    bebidaLivrePorConvidado: number
    bebidaLivreMinimo: number
    bebidaLivreMinimoConvidados: number
    entrada: number
    barraca50: number
    barraca80: number
    barraca120: number
    refrigerante: number
    suco: number
    pizzaiolo: number
    ajudante: number
    garcom: number
  }
  /** Tabela de referência por região, impressa no catálogo do PDF. */
  deslocamento: {
    fortaleza: number
    eusebio: number
  }
  /** Valor sugerido ao ativar o deslocamento em um orçamento da Ilha. */
  deslocamentoPadrao: {
    valor: number
  }
  pacotes: {
    lanchinhos: number
    acaiEssencial: number
    acaiPremium: number
  }
  imagens: ConfigPdfIlhaImagens
}

export type ConfigPdf = {
  precos: ConfigPdfPrecos
  adicionais: ConfigPdfAdicionais
  capa: ConfigPdfCapa
  cardapio: ConfigPdfCardapio
  ilha: ConfigPdfIlha
}

export type Config = {
  empresa: ConfigEmpresa
  validade: ConfigValidade
  editor: ConfigEditor
  whatsapp: ConfigWhatsApp
  pdf: ConfigPdf
}

export const CONFIG_DEFAULT: Config = {
  empresa: {
    nomeFantasia: 'Maná Pizzas & Eventos',
    telefone: '(85) 99280-3884',
    whatsapp: '(85) 99280-3884',
    email: '',
    instagram: '@manarodizio',
    site: 'manarodizio.com.br',
    endereco: 'Fortaleza, CE',
    cnpj: '',
    cidade: 'Fortaleza',
    estado: 'CE',
  },
  validade: {
    horas: 48,
  },
  editor: {
    convidadosPadrao: {
      adultos: 25,
      criancas0a4: 0,
      criancas5a9: 0,
    },
    pagamentoPadrao: 'parcelado',
    deslocamentoPadrao: {
      ativo: false,
      valor: 150,
    },
  },
  whatsapp: {
    template: [
      'Oi{nome},',
      '',
      'Segue o orçamento da {empresa} para o evento{deData}{emCidade}.',
      '',
      'O PDF traz os 3 planos lado a lado. Escolhe o que combina mais com o seu evento.',
      'Condição: {condicao}.',
      '',
      'Válido por {validadeHoras}h. Qualquer dúvida, me chama aqui!',
    ].join('\n'),
  },
  pdf: {
    precos: {
      premium: { ...PRECOS_PLANOS.premium },
      livreBebida: { ...PRECOS_PLANOS.livreBebida },
      livreSemBebida: { ...PRECOS_PLANOS.livreSemBebida },
      unidade: { ...PRECOS_PLANOS.unidade },
    },
    adicionais: {
      entrada: ADICIONAL_ENTRADA,
      salgadoExtra: ADICIONAL_SALGADO_EXTRA,
      parcelas: PARCELAS,
      limiteKmDeslocamento: LIMITE_KM_DESLOCAMENTO,
    },
    capa: {
      sobreKicker: 'Sobre a Maná',
      sobreTitulo: 'Pizzaria napolitana de bairro',
      sobreCorpo:
        'Massa maturada por 12 horas em fermentação natural, ingredientes selecionados e o cuidado de quem entende que pizza boa começa muito antes do forno.',
      promessas: [
        {
          titulo: 'Massa maturada 12h',
          corpo: 'Fermentação natural lenta, digestiva e crocante na medida.',
        },
        {
          titulo: 'Chega 30 min antes',
          corpo: 'Tudo pronto e quente na sua casa quando o primeiro convidado chegar.',
        },
        {
          titulo: 'Cozinha limpa no final',
          corpo: 'A gente monta, serve, desmonta e deixa a cozinha como encontrou.',
        },
      ],
      contatoRodape: 'manarodizio.com.br',
    },
    cardapio: {
      salgadosCustomizados: [],
      docesCustomizados: [],
    },
    ilha: {
      itens: { ...PRECOS_ILHA.itens },
      deslocamento: { ...PRECOS_ILHA.deslocamento },
      deslocamentoPadrao: { valor: PRECOS_ILHA.deslocamento.fortaleza },
      pacotes: { ...PRECOS_ILHA.pacotes },
      imagens: {},
    },
  },
}
