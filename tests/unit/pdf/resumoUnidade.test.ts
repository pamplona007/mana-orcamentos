import { describe, expect, it } from 'vitest'
import { calcularTotais } from '@/utils/calculo'
import { pessoasPorPizzaTexto, resumoUnidade, textoFaixaConvidados } from '@/pdf/utils'
import { makeState } from '../../helpers'

// PAMP-344 (revisão): a página do plano 4 volta a imprimir convidados e pizzas
// sugeridas. Estes testes travam os números, não só o texto do código-fonte.
describe('resumoUnidade do plano 4', () => {
  it('soma crianças de 5 a 9 como equivalentes e conta os convidados brutos', () => {
    const convidados = { adultos: 20, criancas0a4: 0, criancas5a9: 10 }
    const totais = calcularTotais('unidade', makeState({ convidados }))
    const resumo = resumoUnidade(convidados, totais)

    expect(resumo.convidadosBrutos).toBe(30)
    expect(resumo.adultosEquivalentes).toBe(25)
    expect(resumo.pizzas).toBe(15)
  })

  it('crianças de 0 a 4 entram nos brutos e não entram nos equivalentes', () => {
    const convidados = { adultos: 20, criancas0a4: 4, criancas5a9: 0 }
    const resumo = resumoUnidade(convidados, calcularTotais('unidade', makeState({ convidados })))

    expect(resumo.convidadosBrutos).toBe(24)
    expect(resumo.adultosEquivalentes).toBe(20)
    expect(resumo.pizzas).toBe(12)
  })

  it('sem crianças, os convidados brutos e os equivalentes são iguais', () => {
    const convidados = { adultos: 25, criancas0a4: 0, criancas5a9: 0 }
    const resumo = resumoUnidade(convidados, calcularTotais('unidade', makeState({ convidados })))

    expect(resumo.convidadosBrutos).toBe(25)
    expect(resumo.adultosEquivalentes).toBe(25)
    expect(resumo.pizzas).toBe(15)
  })

  it('a frase de convidados mostra os equivalentes só quando diferem dos brutos', () => {
    expect(textoFaixaConvidados({ convidadosBrutos: 25, adultosEquivalentes: 25, pizzas: 15 })).toBe(
      '25 convidados',
    )
    expect(textoFaixaConvidados({ convidadosBrutos: 30, adultosEquivalentes: 25, pizzas: 15 })).toBe(
      '30 convidados (25 adultos equivalentes)',
    )
  })

  it('a relação "1 pizza a cada X pessoas" sai do fator real de pizzas', () => {
    expect(pessoasPorPizzaTexto()).toBe('1,67')
  })
})
