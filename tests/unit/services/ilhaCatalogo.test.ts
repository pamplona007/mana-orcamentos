import { describe, expect, it } from 'vitest'
import {
  NOTA_DESLOCAMENTO_ILHA,
  linhasDeslocamentoIlha,
  precoTextoItemIlha,
  regraBebidaLivreTexto,
} from '@/services/ilhaCatalogo'
import { ITENS_ILHA, type IlhaItemDef } from '@/services/ilha'
import { PRECOS_ILHA } from '@/services/precos'

// O espaço entre "R$" e o número é um NBSP no pt-BR; normalizamos para comparar o texto legível.
const legivel = (texto: string) => texto.replace(/\u00a0/g, ' ')

function itemPorId(id: IlhaItemDef['id']): IlhaItemDef {
  const item = ITENS_ILHA.find((candidato) => candidato.id === id)
  if (!item) throw new Error(`item ${id} não existe no catálogo`)
  return item
}

// PAMP-339: o catálogo da Ilha e a página do plano 4 usam os mesmos textos de regra,
// preço e deslocamento. Estes testes travam o conteúdo que o cliente lê no PDF.
describe('apresentação compartilhada da Ilha', () => {
  describe('regraBebidaLivreTexto', () => {
    it('explica até o mínimo de convidados e o adicional por convidado, vindos da config', () => {
      expect(legivel(regraBebidaLivreTexto(PRECOS_ILHA.itens))).toBe(
        'Até 20 convidados. Cada convidado a mais: R$ 8,00.',
      )
    })

    it('acompanha a configuração quando o limite e o adicional mudam', () => {
      const precos = {
        ...PRECOS_ILHA.itens,
        bebidaLivreMinimoConvidados: 30,
        bebidaLivrePorConvidado: 10,
      }
      expect(legivel(regraBebidaLivreTexto(precos))).toBe(
        'Até 30 convidados. Cada convidado a mais: R$ 10,00.',
      )
    })
  })

  describe('precoTextoItemIlha', () => {
    it('mostra o valor até o mínimo de convidados na bebida livre, sem unidade', () => {
      expect(legivel(precoTextoItemIlha(itemPorId('bebidaLivre'), PRECOS_ILHA.itens))).toBe(
        'R$ 300,00',
      )
    })

    it('segue o piso da config na bebida livre', () => {
      const precos = { ...PRECOS_ILHA.itens, bebidaLivreMinimo: 450 }
      expect(legivel(precoTextoItemIlha(itemPorId('bebidaLivre'), precos))).toBe('R$ 450,00')
    })

    it('não repete a unidade quando a linha já diz o que é cobrado', () => {
      expect(legivel(precoTextoItemIlha(itemPorId('pizza'), PRECOS_ILHA.itens))).toBe('R$ 35,00')
      expect(legivel(precoTextoItemIlha(itemPorId('refrigerante'), PRECOS_ILHA.itens))).toBe(
        'R$ 17,00',
      )
    })

    it('mantém "profissional" nas equipes, porque o preço é por pessoa', () => {
      expect(legivel(precoTextoItemIlha(itemPorId('pizzaiolo'), PRECOS_ILHA.itens))).toBe(
        'R$ 150,00 / profissional',
      )
    })
  })

  it('descreve a bebida livre sem números fixos, para não divergir da config', () => {
    expect(itemPorId('bebidaLivre').descricao).not.toMatch(/\d/)
  })

  describe('linhasDeslocamentoIlha', () => {
    it('lista só as regiões cobradas, na ordem do catálogo, com o valor da config', () => {
      const linhas = linhasDeslocamentoIlha(PRECOS_ILHA.deslocamento)
      expect(linhas.map((linha) => linha.rotulo)).toEqual([
        'Fortaleza / Messejana',
        'Eusébio / Caucaia',
      ])
      expect(linhas.map((linha) => legivel(linha.texto))).toEqual(['R$ 60,00', 'R$ 100,00'])
    })

    it('reflete a região quando a config muda', () => {
      const linhas = linhasDeslocamentoIlha({ fortaleza: 75, eusebio: 120 })
      expect(linhas.map((linha) => legivel(linha.texto))).toEqual(['R$ 75,00', 'R$ 120,00'])
    })
  })

  it('usa a mesma nota de cobrança única por evento nas duas páginas', () => {
    expect(NOTA_DESLOCAMENTO_ILHA).toBe('Cobrado uma vez por evento, cobrindo todo o serviço.')
  })
})
