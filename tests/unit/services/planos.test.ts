import { describe, expect, it } from 'vitest'
import { PLANO_POR_ID, PLANOS, OPCIONAIS, descricaoDeslocamento } from '@/services/planos'
import {
  ADICIONAL_ENTRADA,
  ADICIONAL_SALGADO_EXTRA,
  BATE_LIMITE_HORAS,
  DESCONTO_AVISTA,
  LIMITE_KM_DESLOCAMENTO,
  PARCELAS,
  PIZZAS_POR_CONVIDADO,
  PRECOS_PLANOS,
} from '@/services/precos'
import { SABORES_DOCES, SABORES_PREMIUM, SABORES_SALGADOS, SABORES } from '@/services/cardapio'

describe('tabela comercial dos 4 planos', () => {
  it('tem exatamente 4 planos', () => {
    expect(PLANOS).toHaveLength(4)
  })

  it('numera e ordena os planos de 1 a 4', () => {
    expect(PLANOS.map((p) => p.numero)).toEqual([1, 2, 3, 4])
  })

  it('mapeia todos os ids em PLANO_POR_ID', () => {
    expect(Object.keys(PLANO_POR_ID).sort()).toEqual(
      ['livre-bebida', 'livre-sem-bebida', 'premium', 'unidade'].sort(),
    )
  })

  it('fixa os preços de tabela por pessoa de cada plano', () => {
    expect(PLANO_POR_ID.premium.precoPessoaParcelado).toBe(117.6)
    expect(PLANO_POR_ID['livre-bebida'].precoPessoaParcelado).toBe(66)
    expect(PLANO_POR_ID['livre-sem-bebida'].precoPessoaParcelado).toBe(58.8)
    expect(PLANO_POR_ID.unidade.precoPessoaParcelado).toBe(78.5)
  })

  it('espelha PRECOS_PLANOS em cada plano', () => {
    expect(PLANO_POR_ID.premium.precoPessoaParcelado).toBe(PRECOS_PLANOS.premium.parcelado)
    expect(PLANO_POR_ID['livre-bebida'].precoPessoaParcelado).toBe(
      PRECOS_PLANOS.livreBebida.parcelado,
    )
    expect(PLANO_POR_ID['livre-sem-bebida'].precoPessoaParcelado).toBe(
      PRECOS_PLANOS.livreSemBebida.parcelado,
    )
    expect(PLANO_POR_ID.unidade.precoPessoaParcelado).toBe(PRECOS_PLANOS.unidade.parcelado)
  })

  it('todos os planos têm inclusos', () => {
    for (const plano of PLANOS) {
      expect(plano.inclusos.length).toBeGreaterThan(0)
      expect(plano.duracao).toBe('3 horas')
    }
  })

  it('o plano por unidade cobra por pizza a 0,6 pizza por convidado', () => {
    expect(PLANO_POR_ID.unidade.pizzasPorPessoa).toBe(PIZZAS_POR_CONVIDADO)
    expect(PLANO_POR_ID.unidade.precoPizzaParcelado).toBe(78.5)
  })

  it('o Premium expõe os sabores premium', () => {
    expect(PLANO_POR_ID.premium.saboresPremium).toEqual(SABORES_PREMIUM)
  })

  // PAMP-304: os textos de uso ideal são copy de plano (fonte única do PDF).
  it('expõe o uso ideal dos planos que levam badge', () => {
    expect(PLANO_POR_ID.premium.usoIdeal).toBe('ideal para evendos corporativos')
    expect(PLANO_POR_ID['livre-bebida'].usoIdeal).toBe('ideal para aniversários')
    expect(PLANO_POR_ID.unidade.usoIdeal).toBe(
      'ideal para eventos com outras opções de alimentos, como buffets ou aniversários de 15 anos',
    )
    expect(PLANO_POR_ID['livre-sem-bebida'].usoIdeal).toBeUndefined()
  })

  // Decisão PAMP-277 #8: a contagem de sabores é sempre derivada do cardápio,
  // nunca escrita à mão nos textos.
  it('não carrega número literal de sabores nos textos dos planos', () => {
    for (const plano of PLANOS) {
      for (const item of plano.inclusos) {
        expect(item).not.toMatch(/\d+\s+sabores/)
      }
      expect(plano.descricao).not.toMatch(/\d+\s+sabores/)
    }
  })
})

describe('constantes comerciais', () => {
  it('fixa os adicionais e as condições de pagamento', () => {
    expect(ADICIONAL_ENTRADA).toBe(350)
    expect(ADICIONAL_SALGADO_EXTRA).toBe(75)
    expect(DESCONTO_AVISTA).toBe(0.15)
    expect(PARCELAS).toBe(10)
    expect(PIZZAS_POR_CONVIDADO).toBe(0.6)
    expect(LIMITE_KM_DESLOCAMENTO).toBe(25)
    expect(BATE_LIMITE_HORAS).toBe(22)
  })

  it('expõe os opcionais com os mesmos valores', () => {
    expect(OPCIONAIS.entrada.valor).toBe(ADICIONAL_ENTRADA)
    expect(OPCIONAIS.salgadoExtra.valor).toBe(ADICIONAL_SALGADO_EXTRA)
  })

  it('deriva a descrição do deslocamento do limite configurado', () => {
    expect(descricaoDeslocamento(LIMITE_KM_DESLOCAMENTO)).toBe(
      'Para eventos acima de 25 km do centro de Fortaleza',
    )
    expect(descricaoDeslocamento(40)).toBe('Para eventos acima de 40 km do centro de Fortaleza')
  })
})

describe('cardápio', () => {
  it('tem sabores salgados, doces e premium', () => {
    expect(SABORES_SALGADOS.length).toBeGreaterThan(0)
    expect(SABORES_DOCES.length).toBeGreaterThan(0)
    expect(SABORES_PREMIUM.length).toBeGreaterThan(0)
  })

  it('as listas por categoria somam o catálogo inteiro', () => {
    expect(SABORES_SALGADOS.length + SABORES_DOCES.length + SABORES_PREMIUM.length).toBe(
      SABORES.length,
    )
  })

  it('fixa a contagem atual do catálogo (rede de segurança do estágio 9)', () => {
    expect(SABORES_SALGADOS).toHaveLength(21)
    expect(SABORES_DOCES).toHaveLength(6)
    expect(SABORES_PREMIUM).toHaveLength(8)
  })
})
