export type PrecoPlano = {
  parcelado: number
}

/**
 * Tabela de preços de tabela (cartão). O valor à vista é derivado do total
 * aplicando o percentual global de desconto (config.pdf.adicionais.descontoAvista),
 * fonte única do preço Pix.
 */
export const PRECOS_PLANOS = {
  premium: { parcelado: 117.6 },
  livreBebida: { parcelado: 66 },
  livreSemBebida: { parcelado: 58.8 },
  unidade: { parcelado: 78.5 },
} as const satisfies Record<string, PrecoPlano>

export const ADICIONAL_ENTRADA = 350
export const ADICIONAL_SALGADO_EXTRA = 75
export const DESCONTO_AVISTA = 0.15
/** Sinal de reserva da data (30%), independente do desconto à vista. */
export const SINAL_RESERVA = 0.3
export const PARCELAS = 10
export const LIMITE_KM_DESLOCAMENTO = 25
export const BATE_LIMITE_HORAS = 22
export const PIZZAS_POR_CONVIDADO = 0.6

/**
 * Preços do tipo "Ilha de pizzas" (PAMP-294 — decisão final v2). Todos são
 * editáveis em Configurações; aqui é só o valor de fábrica. A regra comercial
 * é: total = Σ (quantidade × valor unitário) + deslocamento, deslocamento antes
 * do desconto. Bebida livre cobra por convidado com mínimo em reais.
 */
export type PrecosIlhaItem = {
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

export type PrecosIlhaDeslocamento = {
  fortaleza: number
  eusebio: number
}

export type PrecosIlhaPacotes = {
  lanchinhos: number
  acaiEssencial: number
  acaiPremium: number
}

export type PrecosIlha = {
  itens: PrecosIlhaItem
  deslocamento: PrecosIlhaDeslocamento
  pacotes: PrecosIlhaPacotes
}

export const PRECOS_ILHA: PrecosIlha = {
  itens: {
    pizza: 35,
    bebidaLivrePorConvidado: 8,
    bebidaLivreMinimo: 300,
    bebidaLivreMinimoConvidados: 20,
    entrada: 350,
    barraca50: 650,
    barraca80: 900,
    barraca120: 1200,
    refrigerante: 17,
    suco: 20,
    pizzaiolo: 150,
    ajudante: 100,
    garcom: 150,
  },
  deslocamento: {
    fortaleza: 60,
    eusebio: 100,
  },
  pacotes: {
    lanchinhos: 900,
    acaiEssencial: 600,
    acaiPremium: 800,
  },
}
