import { describe, expect, it } from 'vitest'
import { calcularTotais } from '@/utils/calculo'
import {
  PLANO_TOTAL_KEY,
  contarSabores,
  linhaDesconto,
  pdfFormatBRL,
  pessoasPorPizzaTexto,
  renderizarSabores,
  textoBonusDeslocamento,
  textoCalculoUnidade,
  textoCondicaoReserva,
  resumoUnidade,
} from '@/pdf/utils'
import { PLANO_POR_ID } from '@/services/planos'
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
  // Decisão PAMP-277 #8: a contagem vem das listas, não de um literal.
  it('soma salgados e doces padrão', () => {
    expect(contarSabores(makeConfig())).toBe(27)
  })

  it('soma salgados e doces customizados', () => {
    const config = makeConfig({
      pdf: {
        cardapio: {
          salgadosCustomizados: ['A', 'B', 'C'],
          docesCustomizados: ['D', 'E'],
        },
      },
    })
    expect(contarSabores(config)).toBe(5)
  })

  it('usa a lista canônica quando a customizada está vazia', () => {
    const config = makeConfig({ pdf: { cardapio: { salgadosCustomizados: [] } } })
    expect(contarSabores(config)).toBe(21 + 6)
  })
})

describe('renderizarSabores', () => {
  const textoPlano23 = '{{sabores}} sabores tradicionais e especiais (doces e salgados)'
  const textoPlano4 = '{{sabores}} sabores tradicionais e especiais'

  it('preenche a contagem padrão sem mudar o texto comercial', () => {
    expect(renderizarSabores(textoPlano23, makeConfig())).toBe(
      '27 sabores tradicionais e especiais (doces e salgados)',
    )
    expect(renderizarSabores(textoPlano4, makeConfig())).toBe(
      '27 sabores tradicionais e especiais',
    )
  })

  it('preenche a contagem derivada do cardápio customizado', () => {
    const config = makeConfig({
      pdf: {
        cardapio: {
          salgadosCustomizados: ['A', 'B', 'C'],
          docesCustomizados: ['D', 'E'],
        },
      },
    })
    expect(renderizarSabores(textoPlano23, config)).toBe(
      '5 sabores tradicionais e especiais (doces e salgados)',
    )
    expect(renderizarSabores(textoPlano4, config)).toBe('5 sabores tradicionais e especiais')
  })

  // O comparativo exibe os planos 2 e 3; o plano 4 usa a mesma contagem.
  it('renderiza a contagem derivada nos planos 2, 3 e 4', () => {
    const casos = [
      {
        config: makeConfig(),
        linha23: '27 sabores tradicionais e especiais (doces e salgados)',
        linha4: '27 sabores tradicionais e especiais',
      },
      {
        config: makeConfig({
          pdf: {
            cardapio: {
              salgadosCustomizados: ['A', 'B', 'C'],
              docesCustomizados: ['D', 'E'],
            },
          },
        }),
        linha23: '5 sabores tradicionais e especiais (doces e salgados)',
        linha4: '5 sabores tradicionais e especiais',
      },
    ]

    for (const { config, linha23, linha4 } of casos) {
      for (const id of ['livre-bebida', 'livre-sem-bebida'] as const) {
        const linhas = PLANO_POR_ID[id].inclusos.map((item) => renderizarSabores(item, config))
        expect(linhas).toContain(linha23)
      }
      const linhasUnidade = PLANO_POR_ID.unidade.inclusos.map((item) =>
        renderizarSabores(item, config),
      )
      expect(linhasUnidade).toContain(linha4)
    }
  })

  it('o comparativo não usa mais remendo por regex', () => {
    expect(pageComparativo).not.toContain('substituirContagemSabores')
    expect(pageComparativo).toContain('renderizarSabores')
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
    expect(texto).toContain('No Pix, o total corresponde ao valor à vista')
    expect(texto).not.toMatch(/% de desconto/)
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
  // PAMP-305: o texto não exibe mais o percentual do desconto.
  it('separa o sinal de 30% do "à vista no Pix" sem percentual', () => {
    expect(textoCondicaoReserva(makeConfig())).toBe(
      'Sinal de 30% do valor no Pix para reservar a data. À vista no Pix.',
    )
    const texto = textoCondicaoReserva(
      makeConfig({ pdf: { adicionais: { descontoAvista: 0.2 } } }),
    )
    expect(texto).toContain('À vista no Pix.')
    expect(texto).not.toMatch(/% de desconto/)
  })

  it('não trata o sinal de 30% como desconto à vista', () => {
    const texto = textoCondicaoReserva(makeConfig())
    expect(texto).not.toContain('ou 30%')
    expect(texto).toContain('Sinal de 30%')
    expect(texto).not.toMatch(/% de desconto/)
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
