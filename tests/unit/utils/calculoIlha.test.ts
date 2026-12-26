import { describe, expect, it } from 'vitest'
import type { Deslocamento, Desconto, IlhaPayload, IlhaPacoteId } from '@/types/orcamento'
import { calcularTotaisIlha } from '@/utils/calculoIlha'
import { formatBRL } from '@/utils/money'
import { ILHA_VAZIA } from '@/services/ilha'
import { makeConfig } from '../../helpers'

function payload(
  itens: Partial<IlhaPayload['itens']> = {},
  pacotes: Partial<Record<IlhaPacoteId, number>> = {},
  deslocamento: Deslocamento = { ativo: false, valor: 0 },
): IlhaPayload {
  return {
    itens: { ...ILHA_VAZIA.itens, ...itens },
    pacotes: { ...ILHA_VAZIA.pacotes, ...pacotes },
    deslocamento,
  }
}

function calcular(ilha: IlhaPayload, desconto: Desconto = { tipo: 'nenhum', valor: 0 }) {
  const config = makeConfig()
  return calcularTotaisIlha(ilha, desconto, { precos: config.pdf.ilha })
}

describe('calcularTotaisIlha', () => {
  it('zera o total quando nenhum item foi escolhido', () => {
    const totais = calcular(payload())
    expect(totais.itens).toEqual([])
    expect(totais.subtotal).toBe(0)
    expect(totais.total).toBe(0)
    expect(totais.totalAvista).toBe(0)
  })

  it('soma quantidade × valor unitário dos itens', () => {
    const totais = calcular(payload({ pizza: 10 }))
    expect(totais.subtotal).toBe(350)
    expect(totais.itens).toEqual([
      { rotulo: 'Pizza', quantidade: 10, valorUnitario: 35, total: 350 },
    ])
    expect(totais.total).toBe(350)
    expect(totais.totalAvista).toBe(350)
  })

  it('cobra a bebida livre com R$ 300 até 20 convidados e R$ 8 por convidado a mais', () => {
    expect(calcular(payload({ bebidaLivre: 10 })).subtotal).toBe(300)
    expect(calcular(payload({ bebidaLivre: 20 })).subtotal).toBe(300)
    expect(calcular(payload({ bebidaLivre: 21 })).subtotal).toBe(308)
    expect(calcular(payload({ bebidaLivre: 30 })).subtotal).toBe(380)
    expect(calcular(payload({ bebidaLivre: 50 })).subtotal).toBe(540)
  })

  it('mostra na linha da bebida livre a conta que fecha o valor', () => {
    const bebida = calcular(payload({ bebidaLivre: 21 })).itens[0]
    expect(bebida?.total).toBe(308)
    expect(bebida?.detalhe).toBe(
      `Até 20 convidados: ${formatBRL(300)} + 1 convidado a mais × ${formatBRL(8)}`,
    )
  })

  it('descreve só o valor fixo quando o evento fica no limite de convidados', () => {
    const bebida = calcular(payload({ bebidaLivre: 12 })).itens[0]
    expect(bebida?.detalhe).toBe(`Até 20 convidados: ${formatBRL(300)}`)
  })

  it('pluraliza os convidados a mais na descrição da bebida livre', () => {
    const bebida = calcular(payload({ bebidaLivre: 50 })).itens[0]
    expect(bebida?.detalhe).toBe(
      `Até 20 convidados: ${formatBRL(300)} + 30 convidados a mais × ${formatBRL(8)}`,
    )
  })

  it('pluraliza o limite de convidados na descrição quando ele é 1', () => {
    const precos = makeConfig({ pdf: { ilha: { itens: { bebidaLivreMinimoConvidados: 1 } } } })
      .pdf.ilha
    const bebida = calcularTotaisIlha(payload({ bebidaLivre: 3 }), { tipo: 'nenhum', valor: 0 }, {
      precos,
    }).itens[0]
    expect(bebida?.detalhe).toBe(
      `Até 1 convidado: ${formatBRL(300)} + 2 convidados a mais × ${formatBRL(8)}`,
    )
  })

  it('não cria descrição para os itens que não são bebida livre', () => {
    expect(calcular(payload({ pizza: 2 })).itens[0]).not.toHaveProperty('detalhe')
  })

  it('separa os pacotes extras dos itens e soma os dois no subtotal', () => {
    const totais = calcular(payload({ pizza: 1 }, { lanchinhos: 1, acaiEssencial: 2 }))
    expect(totais.subtotal).toBe(35 + 900 + 1200)
    expect(totais.itens.map((item) => item.rotulo)).toEqual(['Pizza'])
    expect(totais.pacotes.map((item) => item.rotulo)).toEqual([
      'Lanchinhos Maná',
      'Maná Açaí Rodízio — Essencial',
    ])
  })

  it('aplica o deslocamento antes do desconto manual', () => {
    const totais = calcular(
      payload({ pizza: 10 }, {}, { ativo: true, valor: 60 }),
      { tipo: 'percentual', valor: 10 },
    )
    expect(totais.subtotal).toBe(350)
    expect(totais.deslocamento).toBe(60)
    expect(totais.descontoAplicado).toBe(41)
    expect(totais.total).toBe(369)
    expect(totais.totalAvista).toBe(369)
  })

  it('cobra o valor digitado no deslocamento quando ele está ativo', () => {
    expect(calcular(payload({ pizza: 1 }, {}, { ativo: true, valor: 85 })).deslocamento).toBe(85)
  })

  it('não cobra deslocamento quando ele está desativado, mesmo com valor preenchido', () => {
    const totais = calcular(payload({ pizza: 1 }, {}, { ativo: false, valor: 85 }))
    expect(totais.deslocamento).toBe(0)
    expect(totais.total).toBe(35)
  })

  it('não cobra deslocamento negativo', () => {
    expect(calcular(payload({ pizza: 1 }, {}, { ativo: true, valor: -20 })).deslocamento).toBe(0)
  })

  it('nunca deixa o total abaixo de zero', () => {
    const totais = calcular(payload({ pizza: 1 }), { tipo: 'absoluto', valor: 999 })
    expect(totais.total).toBe(0)
  })

  // PAMP-329: o valor calculado já é o valor à vista — nada de desconto em cima.
  it('não aplica desconto à vista sobre o total', () => {
    const totais = calcular(payload({ pizza: 3 }, {}, { ativo: true, valor: 60 }))
    expect(totais.total).toBe(165)
    expect(totais.totalAvista).toBe(totais.total)
    expect(totais.totalAvista).not.toBe(Math.round(totais.total * 0.85 * 100) / 100)
  })

  it('não devolve mais nenhum campo de parcelamento', () => {
    const totais = calcular(payload({ pizza: 3 }, {}, { ativo: true, valor: 60 }))
    expect(totais).not.toHaveProperty('totalParcelado')
    expect(totais).not.toHaveProperty('parcela10x')
    expect(totais).not.toHaveProperty('ultimaParcela')
  })
})
