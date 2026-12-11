import { describe, expect, it } from 'vitest'
import { calcularSubtotal, calcularTotais } from '@/utils/calculo'
import type { ConfigPdfPrecos } from '@/types/config'
import type { Desconto } from '@/types/orcamento'
import { PRECOS_PLANOS } from '@/services/precos'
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
        premium: { parcelado: 200 },
      }).subtotal,
    ).toBe(5000)
  })

  it('aplica o preço configurado também ao plano por unidade', () => {
    const r = calcularSubtotal('unidade', VINTE_E_CINCO, {
      ...precos,
      unidade: { parcelado: 100 },
    })
    expect(r.subtotal).toBe(1500)
  })

  // Regressão (PAMP-232 #6): os helpers de preço por plano precisam ler os
  // quatro caminhos configuráveis, não só premium/unidade.
  it('lê o preço configurado dos quatro planos', () => {
    const configurados: ConfigPdfPrecos = {
      premium: { parcelado: 100 },
      livreBebida: { parcelado: 200 },
      livreSemBebida: { parcelado: 300 },
      unidade: { parcelado: 40 },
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

describe('calcularTotais: valor à vista direto', () => {
  it('o valor à vista é o próprio total, sem desconto em cima', () => {
    const t = calcularTotais('premium', makeState())

    expect(t.total).toBe(2940)
    expect(t.totalAvista).toBe(2940)
    expect(t.totalAvista).toBe(t.total)
    // Falha se o desconto de 15% voltar: 2.940 × 0,85 = 2.499.
    expect(t.totalAvista).not.toBe(Math.round(t.total * 0.85 * 100) / 100)
  })

  it('vale para os quatro planos', () => {
    for (const plano of ['premium', 'livre-bebida', 'livre-sem-bebida', 'unidade'] as const) {
      const t = calcularTotais(plano, makeState())
      expect(t.totalAvista).toBe(t.total)
    }
  })

  it('não devolve mais nenhum campo de parcelamento', () => {
    const t = calcularTotais('premium', makeState())
    expect(t).not.toHaveProperty('totalParcelado')
    expect(t).not.toHaveProperty('parcela10x')
    expect(t).not.toHaveProperty('ultimaParcela')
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

  it('os 4 planos reagem ao deslocamento e ao desconto', () => {
    const cfg = makeConfig()
    const opts = { precos: cfg.pdf.precos }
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
      expect(t.totalAvista).toBe(t.total)
    }
  })
})

describe('calcularTotais: arredondamento a centavos', () => {
  // PAMP-334: sem o desconto à vista, o total do rodízio deixou de passar por
  // arredondamento. Um adulto + uma criança 5-9 no Premium dá 1,5 × 117,60 e
  // grava 176,39999999999998 no snapshot.
  it('entrega o total à vista já em centavos', () => {
    const t = calcularTotais(
      'premium',
      makeState({ convidados: { adultos: 1, criancas0a4: 0, criancas5a9: 1 } }),
    )
    expect(t.totalAvista).toBe(176.4)
  })

  // Preço de centavo ímpar: 2,5 pessoas × 117,65 = 294,125; desconto de 10% =
  // 29,41; total exato 264,715. O total precisa sair 264,72, como o main exibia.
  it('arredonda meio centavo do total como o valor exibido', () => {
    const cfg = makeConfig()
    const precos = {
      ...cfg.pdf.precos,
      premium: { parcelado: 117.65 },
    }
    const t = calcularTotais(
      'premium',
      makeState({
        convidados: { adultos: 2, criancas0a4: 0, criancas5a9: 1 },
        desconto: { tipo: 'percentual', valor: 10 },
      }),
      { precos },
    )
    expect(t.descontoAplicado).toBe(29.41)
    expect(t.totalAvista).toBe(264.72)
  })

  it('mantém desconto e total à vista em centavos para combinações representativas', () => {
    const centavos = (n: number) => Math.round(n * 100) / 100
    const descontos: Desconto[] = [
      { tipo: 'nenhum', valor: 0 },
      { tipo: 'percentual', valor: 10 },
      { tipo: 'percentual', valor: 12.5 },
      { tipo: 'percentual', valor: 33.3 },
      { tipo: 'absoluto', valor: 10.01 },
    ]
    for (const plano of ['premium', 'livre-bebida', 'livre-sem-bebida', 'unidade'] as const) {
      for (let adultos = 1; adultos <= 40; adultos++) {
        for (const criancas5a9 of [0, 1, 3]) {
          for (const desconto of descontos) {
            for (const valorDeslocamento of [0, 150]) {
              const t = calcularTotais(
                plano,
                makeState({
                  convidados: { adultos, criancas0a4: 0, criancas5a9 },
                  desconto,
                  deslocamento: { ativo: valorDeslocamento > 0, valor: valorDeslocamento },
                }),
              )
              expect(t.totalAvista).toBe(centavos(t.totalAvista))
              expect(t.descontoAplicado).toBe(centavos(t.descontoAplicado))
            }
          }
        }
      }
    }
  })
})
