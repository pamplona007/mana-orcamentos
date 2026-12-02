import { describe, expect, it } from 'vitest'
import pageItens from '@/pdf/pages/PageIlhaItens.tsx?raw'
import pagePacotes from '@/pdf/pages/PageIlhaPacotes.tsx?raw'
import pageCatalogo from '@/pdf/pages/PageIlhaCatalogo.tsx?raw'
import documentoColor from '@/pdf/OrcamentoIlhaPDF.tsx?raw'
import documentoPrint from '@/pdf/OrcamentoIlhaPDFPrint.tsx?raw'

describe('PDF da Ilha — tabela e catálogo', () => {
  it('a tabela de itens inclui os pacotes contratados como linhas e não usa linha-resumo', () => {
    expect(pageItens).toContain('[...totais.itens, ...totais.pacotes]')
    expect(pageItens).not.toContain('Pacotes extras')
    expect(pageItens).toContain('Subtotal')
  })

  it('a página de pacotes é um catálogo com os três pacotes', () => {
    expect(pagePacotes).toContain('PACOTES_ILHA.map')
    expect(pagePacotes).not.toContain('selecionados.length === 0')
    expect(pagePacotes).toContain('Contratado')
    expect(pagePacotes).toContain('Não incluído no total')
  })

  it('a página de pacotes usa a imagem configurada com fallback para a arte padrão', () => {
    expect(pagePacotes).toContain('resolverImagemPacote')
    expect(pagePacotes).not.toContain('pacote.imagem')
  })

  it('o catálogo de itens cobre grupos, item por convidado e as regiões de deslocamento', () => {
    expect(pageCatalogo).toContain('itensPorGrupo')
    expect(pageCatalogo).toContain('bebidaLivreMinimoConvidados')
    expect(pageCatalogo).toContain('bebidaLivreMinimo')
    expect(pageCatalogo).toContain('deslocamento.fortaleza')
    expect(pageCatalogo).toContain('deslocamento.eusebio')
  })

  it('as duas variantes montam catálogo de itens e catálogo de pacotes', () => {
    for (const fonte of [documentoColor, documentoPrint]) {
      expect(fonte).toContain('PageIlhaCatalogo')
      expect(fonte).toContain('PageIlhaPacotes')
      expect(fonte).toContain('PageIlhaItens')
    }
  })
})
