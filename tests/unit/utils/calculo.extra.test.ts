import { describe, expect, it } from 'vitest'
import { calcularSubtotal, calcularTotais } from '@/utils/calculo'
import type { ConfigPdfAdicionais, ConfigPdfPrecos } from '@/types/config'
import { DESCONTO_AVISTA, PARCELAS, PRECOS_PLANOS } from '@/services/precos'
import { makeConfig, makeState } from '../../helpers'

const VINTE_E_CINCO = { adultos: 25, criancas0a4: 0, criancas5a9: 0 }

describe('calcularSubtotal: os 4 planos', () => {
  it('premium usa o preço parcelado por pessoa', () => {
    const r = calcularSubtotal('premium', VINTE_E_CINCO)
    expect(r).toMatchObject({ subtotal: 2940, unidades: 25, tipoUnidade: 'pessoas' })
  })

  it('livre com bebida usa o preço parcelado por pessoa', () => {
    const r = calcularSubtotal('livre-bebida', VINTE_E_CINCO)
    expect(r).toMatchObject({ subtotal: 1650, unidades: 25, tipoUnidade: 'pessoas' })
  })

  it('livre sem bebida usa o preço parcelado por pessoa', () => {
    const r = calcularSubtotal('livre-sem-bebida', VINTE_E_CINCO)
    expect(r).toMatchObject({ subtotal: 1470, unidades: 25, tipoUnidade: 'pessoas' })
  })

  it('por unidade cobra por pizza sugerida, não por pessoa', () => {
    const r = calcularSubtotal('unidade', VINTE_E_CINCO)
    expect(r).toMatchObject({ subtotal: 1177.5, unidades: 15, tipoUnidade: 'pizzas' })
  })

  it('todos os planos são calculáveis a partir da tabela comercial', () => {
    expect(calcularSubtotal('premium', VINTE_E_CINCO).subtotal).toBe(
      25 * PRECOS_PLANOS.premium.parcelado,
    )
    expect(calcularSubtotal('livre-bebida', VINTE_E_CINCO).subtotal).toBe(
      25 * PRECOS_PLANOS.livreBebida.parcelado,
    )
    expect(calcularSubtotal('livre-sem-bebida', VINTE_E_CINCO).subtotal).toBe(
      25 * PRECOS_PLANOS.livreSemBebida.parcelado,
    )
    expect(calcularSubtotal('unidade', VINTE_E_CINCO).subtotal).toBe(
      15 * PRECOS_PLANOS.unidade.parcelado,
    )
  })
})

describe('calcularSubtotal: preços configuráveis', () => {
  const precos: ConfigPdfPrecos = makeConfig().pdf.precos

  it('usa os preços da config quando fornecidos', () => {
    expect(
      calcularSubtotal('premium', VINTE_E_CINCO, {
        ...precos,
        premium: { parcelado: 200, avista: 180 },
      }).subtotal,
    ).toBe(5000)
  })

  it('aplica o preço configurado também ao plano por unidade', () => {
    const r = calcularSubtotal('unidade', VINTE_E_CINCO, {
      ...precos,
      unidade: { parcelado: 100, avista: 90 },
    })
    expect(r.subtotal).toBe(1500)
  })

  // Regressão (PAMP-232 #6): os helpers de preço por plano precisam ler os
  // quatro caminhos configuráveis, não só premium/unidade.
  it('lê o preço configurado dos quatro planos', () => {
    const configurados: ConfigPdfPrecos = {
      premium: { parcelado: 100, avista: 90 },
      livreBebida: { parcelado: 200, avista: 180 },
      livreSemBebida: { parcelado: 300, avista: 270 },
      unidade: { parcelado: 40, avista: 36 },
    }

    expect(calcularSubtotal('premium', VINTE_E_CINCO, configurados).subtotal).toBe(2500)
    expect(calcularSubtotal('livre-bebida', VINTE_E_CINCO, configurados).subtotal).toBe(5000)
    expect(calcularSubtotal('livre-sem-bebida', VINTE_E_CINCO, configurados).subtotal).toBe(7500)
    expect(calcularSubtotal('unidade', VINTE_E_CINCO, configurados).subtotal).toBe(600)
  })
})

describe('calcularTotais: descontos e deslocamento', () => {
  it('aplica desconto percentual sobre o subtotal', () => {
    const t = calcularTotais(
      'premium',
      makeState({ desconto: { tipo: 'percentual', valor: 10 } }),
    )
    expect(t.descontoAplicado).toBe(294)
    expect(t.total).toBe(2646)
  })

  it('percentual acima de 100 é limitado a 100%', () => {
    const t = calcularTotais(
      'premium',
      makeState({ desconto: { tipo: 'percentual', valor: 150 } }),
    )
    expect(t.descontoAplicado).toBe(2940)
    expect(t.total).toBe(0)
  })

  it('desconto absoluto é limitado à base (subtotal + deslocamento)', () => {
    const t = calcularTotais(
      'premium',
      makeState({
        desconto: { tipo: 'absoluto', valor: 99999 },
        deslocamento: { ativo: true, valor: 150 },
      }),
    )
    expect(t.descontoAplicado).toBe(3090)
    expect(t.total).toBe(0)
  })

  it('deslocamento inativo não entra na base', () => {
    const t = calcularTotais(
      'premium',
      makeState({ deslocamento: { ativo: false, valor: 500 } }),
    )
    expect(t.deslocamento).toBe(0)
    expect(t.total).toBe(2940)
  })

  it('deslocamento negativo é tratado como zero', () => {
    const t = calcularTotais(
      'premium',
      makeState({ deslocamento: { ativo: true, valor: -100 } }),
    )
    expect(t.deslocamento).toBe(0)
    expect(t.total).toBe(2940)
  })

  it('deslocamento entra ANTES do desconto (a ordem importa)', () => {
    const t = calcularTotais(
      'premium',
      makeState({
        desconto: { tipo: 'percentual', valor: 10 },
        deslocamento: { ativo: true, valor: 150 },
      }),
    )
    // 10% de (2940 + 150) = 309, e não 10% de 2940 = 294.
    expect(t.descontoAplicado).toBe(309)
    expect(t.total).toBe(2781)
  })

  it('desconto absoluto não ultrapassa a base com deslocamento', () => {
    const t = calcularTotais(
      'premium',
      makeState({
        desconto: { tipo: 'absoluto', valor: 3000 },
        deslocamento: { ativo: true, valor: 150 },
      }),
    )
    expect(t.descontoAplicado).toBe(3000)
    expect(t.total).toBe(90)
  })
})

describe('calcularTotais: pagamento à vista e parcelamento', () => {
  it('usa o desconto à vista da config', () => {
    const adicionais: ConfigPdfAdicionais = {
      ...makeConfig().pdf.adicionais,
      descontoAvista: 0.1,
    }
    const t = calcularTotais('premium', makeState(), { adicionais })
    expect(t.totalAvista).toBe(2646)
  })

  it('usa o número de parcelas da config', () => {
    const adicionais: ConfigPdfAdicionais = {
      ...makeConfig().pdf.adicionais,
      parcelas: 6,
    }
    const t = calcularTotais('premium', makeState(), { adicionais })
    expect(t.parcela10x).toBe(490)
  })

  it('parcelamento com total não divisível arredonda a parcela', () => {
    const adicionais: ConfigPdfAdicionais = {
      ...makeConfig().pdf.adicionais,
      parcelas: 7,
    }
    const t = calcularTotais('livre-bebida', makeState(), { adicionais })
    expect(t.total).toBe(1650)
    expect(t.parcela10x).toBe(235.71)
  })

  // Regressão (PAMP-232 #4): a última parcela absorve a diferença de
  // arredondamento, então as parcelas fecham o total cobrado.
  it('expõe a última parcela que fecha o total', () => {
    const adicionais: ConfigPdfAdicionais = {
      ...makeConfig().pdf.adicionais,
      parcelas: 3,
    }
    const precos: ConfigPdfPrecos = {
      ...makeConfig().pdf.precos,
      premium: { parcelado: 10, avista: 9 },
    }
    const t = calcularTotais(
      'premium',
      makeState({ convidados: { adultos: 1, criancas0a4: 0, criancas5a9: 0 } }),
      { precos, adicionais },
    )

    expect(t.total).toBe(10)
    expect(t.parcela10x).toBe(3.33)
    expect(t.ultimaParcela).toBe(3.34)
    expect(t.parcela10x * 2 + t.ultimaParcela).toBe(10)
  })

  it('usa os padrões de desconto à vista e parcelas quando não há config', () => {
    const t = calcularTotais('premium', makeState())

    expect(t.totalAvista).toBe(Math.round(2940 * (1 - DESCONTO_AVISTA) * 100) / 100)
    expect(t.parcela10x).toBe(Math.round((2940 / PARCELAS) * 100) / 100)
  })

  it('expõe o preço por pessoa efetivamente usado', () => {
    const t = calcularTotais('livre-sem-bebida', makeState())
    expect(t.precoPessoaUsado).toBe(PRECOS_PLANOS.livreSemBebida.parcelado)
  })

  it('o plano por unidade expõe pizzas em vez de adultos', () => {
    const t = calcularTotais('unidade', makeState())
    expect(t.adultosEquivalentes).toBe(0)
    expect(t.pizzas).toBe(15)
  })

  it('os 4 planos reagem ao deslocamento e ao desconto da config', () => {
    const cfg = makeConfig()
    const opts = { precos: cfg.pdf.precos, adicionais: cfg.pdf.adicionais }
    const state = makeState({
      desconto: { tipo: 'percentual', valor: 5 },
      deslocamento: { ativo: true, valor: 150 },
    })
    const planos = ['premium', 'livre-bebida', 'livre-sem-bebida', 'unidade'] as const
    for (const plano of planos) {
      const t = calcularTotais(plano, state, opts)
      expect(t.deslocamento).toBe(150)
      expect(t.descontoAplicado).toBeCloseTo((t.subtotal + 150) * 0.05, 2)
      expect(t.total).toBeCloseTo(t.subtotal + 150 - t.descontoAplicado, 2)
    }
  })
})
