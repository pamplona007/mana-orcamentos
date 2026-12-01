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
