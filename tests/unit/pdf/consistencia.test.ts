import { describe, expect, it } from 'vitest'
import { calcularTotais } from '@/utils/calculo'
import {
  PLANO_TOTAL_KEY,
  contarSabores,
  linhaDesconto,
  pessoasPorPizzaTexto,
  substituirContagemSabores,
  textoBonusDeslocamento,
} from '@/pdf/utils'
import { makeConfig, makeState } from '../../helpers'

const norm = (s: string) => s.replace(/\u00a0/g, ' ')

describe('PLANO_TOTAL_KEY', () => {
  // Regressão (PAMP-232 #21): o plano por unidade não pode apontar para premium.
  it('mapeia cada plano para o seu próprio total', () => {
    expect(PLANO_TOTAL_KEY.premium).toBe('premium')
    expect(PLANO_TOTAL_KEY['livre-bebida']).toBe('livreBebida')
    expect(PLANO_TOTAL_KEY['livre-sem-bebida']).toBe('livreSemBebida')
    expect(PLANO_TOTAL_KEY.unidade).toBe('unidade')
  })
})

describe('contarSabores', () => {
  // Regressão (PAMP-232 #20): a contagem vem das listas, não de um literal.
  it('soma salgados e doces padrão', () => {
    expect(contarSabores(makeConfig())).toBe(27)
  })

  it('usa as listas customizadas da config quando existem', () => {
    const config = makeConfig({ pdf: { cardapio: { salgadosCustomizados: ['A', 'B'] } } })
    expect(contarSabores(config)).toBe(2 + 6)
  })

  it('substitui a contagem fixa (30 sabores) pela real', () => {
    expect(substituirContagemSabores('Mesa fixa com 30 sabores.', 27)).toBe(
      'Mesa fixa com 27 sabores.',
    )
    expect(substituirContagemSabores('30 sabores tradicionais e especiais', 27)).toBe(
      '27 sabores tradicionais e especiais',
    )
  })
})

describe('pessoasPorPizzaTexto', () => {
  // Regressão (PAMP-232 #20): 0,6 pizza/pessoa = 1 pizza a cada 1,67 pessoa.
  it('deriva a relação do fator real de pizzas por convidado', () => {
    expect(pessoasPorPizzaTexto()).toBe('1,67')
  })
})

describe('linhaDesconto', () => {
  // Regressão (PAMP-232 #12): o desconto negociado passa a ser impresso.
  it('devolve null quando não há desconto', () => {
    expect(linhaDesconto(calcularTotais('premium', makeState()))).toBeNull()
  })

  it('formata o desconto aplicado', () => {
    const totais = calcularTotais(
      'premium',
      makeState({ desconto: { tipo: 'percentual', valor: 10 } }),
    )
    expect(norm(linhaDesconto(totais) ?? '')).toBe('Desconto negociado: −R$ 294,00')
  })
})

describe('textoBonusDeslocamento', () => {
  // Regressão (PAMP-232 #22): o limite de km deixa de ser write-only.
  it('deriva o bônus do limite configurado', () => {
    expect(textoBonusDeslocamento(makeConfig())).toContain('até 25 km')
    expect(
      textoBonusDeslocamento(
        makeConfig({ pdf: { adicionais: { limiteKmDeslocamento: 40 } } }),
      ),
    ).toContain('até 40 km')
  })
})
