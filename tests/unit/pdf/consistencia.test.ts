import { describe, expect, it } from 'vitest'
import { calcularTotais } from '@/utils/calculo'
import {
  PLANO_TOTAL_KEY,
  contarSabores,
  linhaDesconto,
  pdfFormatBRL,
  pessoasPorPizzaTexto,
  substituirContagemSabores,
  textoBonusDeslocamento,
  textoCalculoUnidade,
  textoCondicaoReserva,
  resumoUnidade,
} from '@/pdf/utils'
import { applyDescontoAvista } from '@/utils/money'
import pageComparativo from '@/pdf/pages/PageComparativo.tsx?raw'
import pageUnidade from '@/pdf/pages/PageUnidade.tsx?raw'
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

describe('pdfFormatBRL', () => {
  // Tipografia de preço do PDF: o valor numérico vira inteiro + centavos,
  // separados para compor o "R$" menor e os centavos sobrescritos.
  it('separa a parte inteira e os centavos do valor formatado', () => {
    expect(pdfFormatBRL(1234.5)).toEqual({ cifrao: 'R$', inteiro: '1.234', centavos: '50' })
    expect(pdfFormatBRL(78.5)).toEqual({ cifrao: 'R$', inteiro: '78', centavos: '50' })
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

describe('resumoUnidade', () => {
  // Decisão PAMP-267 #2: o PDF do plano 4 usa o total cobrado (equivalentes),
  // não a contagem bruta de convidados, e o preço configurado — não o estático.
  const estado = makeState({
    convidados: { adultos: 20, criancas0a4: 0, criancas5a9: 10 },
  })

  it('mostra 30 convidados, 25 equivalentes e 15 pizzas (não 18)', () => {
    const config = makeConfig()
    const total = calcularTotais('unidade', estado, {
      precos: config.pdf.precos,
      adicionais: config.pdf.adicionais,
    })
    const resumo = resumoUnidade(estado.convidados, total, config.pdf.adicionais.descontoAvista)

    expect(resumo).toMatchObject({
      convidadosBrutos: 30,
      adultosEquivalentes: 25,
      pizzas: 15,
      precoPizzaCartao: 78.5,
      precoPizzaPix: 66.72,
    })
  })

  it('a linha do rodapé reconcilia com o total do Pix sem multiplicar o preço unitário', () => {
    const config = makeConfig()
    const total = calcularTotais('unidade', estado, {
      precos: config.pdf.precos,
      adicionais: config.pdf.adicionais,
    })
    const resumo = resumoUnidade(estado.convidados, total, config.pdf.adicionais.descontoAvista)
    const texto = textoCalculoUnidade(resumo, config).replace(/\u00a0/g, ' ')

    expect(texto).toContain('15 pizzas')
    expect(texto).toContain('R$ 78,50 por pizza')
    expect(texto).toContain('15% de desconto sobre o total')
    // Não repete o preço Pix por unidade (66,72), cujo produto não fecha o total.
    expect(texto).not.toContain('66,72')
    // O total impresso é o desconto agregado sobre o preço de tabela.
    expect(
      applyDescontoAvista(resumo.pizzas * resumo.precoPizzaCartao, 0.15),
    ).toBe(total.totalAvista)
  })

  it('deriva o preço por pizza da config, não do valor estático antigo', () => {
    const config = makeConfig({ pdf: { precos: { unidade: { parcelado: 100 } } } })
    const total = calcularTotais('unidade', estado, {
      precos: config.pdf.precos,
      adicionais: config.pdf.adicionais,
    })
    const resumo = resumoUnidade(estado.convidados, total, 0.2)

    expect(resumo.precoPizzaCartao).toBe(100)
    expect(resumo.precoPizzaPix).toBe(80)
  })
})

describe('textoCondicaoReserva', () => {
  // Decisão PAMP-267 #6: sinal de 30% e desconto à vista são independentes.
  it('separa o sinal de 30% do desconto à vista derivado da config', () => {
    expect(textoCondicaoReserva(makeConfig())).toBe(
      'Sinal de 30% do valor no Pix para reservar a data. À vista no Pix com 15% de desconto.',
    )
    expect(
      textoCondicaoReserva(makeConfig({ pdf: { adicionais: { descontoAvista: 0.2 } } })),
    ).toContain('20% de desconto')
  })

  it('não trata o sinal de 30% como desconto à vista', () => {
    const texto = textoCondicaoReserva(makeConfig())
    expect(texto).not.toContain('ou 30%')
    expect(texto).toContain('Sinal de 30%')
    expect(texto).toContain('15% de desconto')
  })
})

describe('exibição das parcelas no PDF', () => {
  // Decisão PAMP-267 #7: só "Nx de R$ Y"; a última parcela não é impressa.
  it('páginas de preço não renderizam a linha da última parcela', () => {
    for (const source of [pageComparativo, pageUnidade]) {
      expect(source).not.toMatch(/ultimaParcela/)
      expect(source).toMatch(/x de/)
    }
  })
})
