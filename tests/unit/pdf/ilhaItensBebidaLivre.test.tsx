import { isValidElement, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { PageIlhaItens } from '@/pdf/pages/PageIlhaItens'
import { ILHA_VAZIA } from '@/services/ilha'
import { calcularTotaisIlha } from '@/utils/calculoIlha'
import { formatBRL } from '@/utils/money'
import { makeConfig } from '../../helpers'

// Percorre a árvore devolvida pela página (sem renderizar o PDF) e junta todo
// texto impresso, para checar o que o cliente lê de fato na tabela de itens.
function textosDe(no: ReactNode): string[] {
  if (typeof no === 'string' || typeof no === 'number') return [String(no)]
  if (Array.isArray(no)) return no.flatMap(textosDe)
  if (isValidElement<{ children?: ReactNode }>(no)) return textosDe(no.props.children)
  return []
}

function paginaComBebidaLivre(convidados: number) {
  const config = makeConfig()
  const ilha = { ...ILHA_VAZIA, itens: { ...ILHA_VAZIA.itens, bebidaLivre: convidados } }
  const totais = calcularTotaisIlha(ilha, { tipo: 'nenhum', valor: 0 }, {
    precos: config.pdf.ilha,
  })
  return PageIlhaItens({ totais, validadeISO: '2026-12-20T12:00:00.000Z', config })
}

const PISO = formatBRL(300)
const ADICIONAL = formatBRL(8)

describe('PDF da Ilha — linha da bebida livre na tabela de itens', () => {
  it.each([
    { convidados: 12, total: 300, conta: `Até 20 convidados: ${PISO}` },
    { convidados: 20, total: 300, conta: `Até 20 convidados: ${PISO}` },
    {
      convidados: 21,
      total: 308,
      conta: `Até 20 convidados: ${PISO} + 1 convidado a mais × ${ADICIONAL}`,
    },
    {
      convidados: 30,
      total: 380,
      conta: `Até 20 convidados: ${PISO} + 10 convidados a mais × ${ADICIONAL}`,
    },
    {
      convidados: 50,
      total: 540,
      conta: `Até 20 convidados: ${PISO} + 30 convidados a mais × ${ADICIONAL}`,
    },
  ])('imprime a conta e o total para $convidados convidados', ({ convidados, total, conta }) => {
    const textos = textosDe(paginaComBebidaLivre(convidados))

    expect(textos).toContain(conta)
    expect(textos).toContain(formatBRL(total))
  })

  // A coluna "Valor indiv." não pode mostrar R$ 8,00 ao lado de um total que não é
  // quantidade × R$ 8,00: quem lê as colunas faria a conta errada.
  it.each([12, 21, 30, 50])(
    'não imprime R$ 8,00 como valor individual da bebida livre com %i convidados',
    (convidados) => {
      const textos = textosDe(paginaComBebidaLivre(convidados))

      expect(textos).not.toContain(ADICIONAL)
      expect(textos).toContain('—')
    },
  )
})
