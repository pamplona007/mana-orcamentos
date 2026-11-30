import { describe, expect, it } from 'vitest'
import { calcularConvidados, calcularPizzasSugeridas } from '@/utils/convidados'

describe('calcularConvidados: casos de borda', () => {
  it('zero convidados dá zero', () => {
    expect(calcularConvidados({ adultos: 0, criancas0a4: 0, criancas5a9: 0 })).toBe(0)
  })

  it('criança 5-9 ímpar vira meia pessoa equivalente', () => {
    expect(calcularConvidados({ adultos: 10, criancas0a4: 0, criancas5a9: 1 })).toBe(10.5)
    expect(calcularConvidados({ adultos: 10, criancas0a4: 0, criancas5a9: 3 })).toBe(11.5)
  })

  it('crianças 0-4 não somam nada', () => {
    expect(calcularConvidados({ adultos: 10, criancas0a4: 99, criancas5a9: 0 })).toBe(10)
  })

  it('clampa cada faixa negativa em zero', () => {
    expect(
      calcularConvidados({ adultos: 10, criancas0a4: -3, criancas5a9: -4 }),
    ).toBe(10)
    expect(calcularConvidados({ adultos: -1, criancas0a4: -1, criancas5a9: -1 })).toBe(0)
  })
})

describe('calcularPizzasSugeridas: casos de borda', () => {
  it('0 convidados = 0 pizzas', () => {
    expect(calcularPizzasSugeridas({ adultos: 0, criancas0a4: 0, criancas5a9: 0 })).toBe(0)
  })

  it('1 adulto = 1 pizza (arredonda 0,6 para cima)', () => {
    expect(calcularPizzasSugeridas({ adultos: 1, criancas0a4: 0, criancas5a9: 0 })).toBe(1)
  })

  it('10 adultos = 6 pizzas', () => {
    expect(calcularPizzasSugeridas({ adultos: 10, criancas0a4: 0, criancas5a9: 0 })).toBe(6)
  })

  it('11 adultos = 7 pizzas (6,6 arredonda para cima)', () => {
    expect(calcularPizzasSugeridas({ adultos: 11, criancas0a4: 0, criancas5a9: 0 })).toBe(7)
  })

  it('11 convidados com meia criança contam no total', () => {
    expect(
      calcularPizzasSugeridas({ adultos: 10, criancas0a4: 0, criancas5a9: 2 }),
    ).toBe(7)
  })
})
