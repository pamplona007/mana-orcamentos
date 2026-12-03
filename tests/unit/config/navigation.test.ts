import { describe, expect, it } from 'vitest'
import {
  NAVIGATION,
  encontrarArea,
  encontrarItem,
  encontrarItemAtivo,
  itensOrdenados,
  sectionsOrdenadas,
} from '@/config/navigation'

const itens = NAVIGATION.flatMap((section) =>
  section.items.flatMap((item) => [item, ...(item.children ?? [])]),
)

describe('registro de navegação', () => {
  it('tem ids e caminhos únicos', () => {
    const ids = itens.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(itens.every((item) => item.path.startsWith('/'))).toBe(true)
  })

  it('descreve as rotas canônicas dos dois tipos e de gestão', () => {
    const caminhos = new Set(itens.map((item) => item.path))
    for (const rota of [
      '/rodizio',
      '/rodizio/historico',
      '/ilha',
      '/ilha/historico',
      '/settings',
    ]) {
      expect(caminhos.has(rota)).toBe(true)
    }
  })

  it('mantém as seções e itens em ordem', () => {
    const secoes = sectionsOrdenadas()
    const ordens = secoes.map((secao) => secao.order)
    expect([...ordens].sort((a, b) => a - b)).toEqual(ordens)

    for (const secao of secoes) {
      const ordensItens = itensOrdenados(secao).map((item) => item.order)
      expect([...ordensItens].sort((a, b) => a - b)).toEqual(ordensItens)
    }
  })

  it('protege toda a navegação por autenticação', () => {
    expect(itens.every((item) => item.requiresAuth)).toBe(true)
  })

  it('expõe a área de orçamentos com subnavegação aninhada', () => {
    const area = encontrarArea('orcamentos')
    expect(area?.path).toBe('/orcamentos')
    expect(area?.description).toBeTruthy()
    expect(area?.children?.map((filho) => filho.path)).toEqual([
      '/orcamentos',
      '/orcamentos/novo',
    ])
  })

  it('não trata como área um item sem filhos', () => {
    expect(encontrarArea('editor')).toBeUndefined()
  })

  it('encontra itens de primeiro nível e de dentro de uma área', () => {
    expect(encontrarItem('editor')?.label).toBe('Editor')
    expect(encontrarItem('orcamentos-novo')?.label).toBe('Novo orçamento')
    expect(encontrarItem('inexistente')).toBeUndefined()
  })

  it('agrupa as etapas sob cada tipo de orçamento', () => {
    const secoes = sectionsOrdenadas()
    const rodizio = secoes.find((secao) => secao.id === 'tipo-rodizio')
    const ilha = secoes.find((secao) => secao.id === 'tipo-ilha')
    expect(rodizio?.eyebrow).toBe('Tipo de orçamento')
    expect(rodizio?.label).toBe('Rodízio em casa')
    expect(rodizio?.items.map((item) => item.path)).toEqual([
      '/rodizio',
      '/rodizio/historico',
    ])
    expect(ilha?.eyebrow).toBe('Tipo de orçamento')
    expect(ilha?.label).toBe('Ilha de pizzas')
    expect(ilha?.items.map((item) => item.path)).toEqual([
      '/ilha',
      '/ilha/historico',
    ])
  })

  it('resolve o item ativo por rota, inclusive dentro de uma área', () => {
    expect(encontrarItemAtivo('/rodizio')?.item.label).toBe('Editor')
    expect(encontrarItemAtivo('/rodizio/preview')?.item.label).toBe('Editor')
    expect(encontrarItemAtivo('/ilha/preview')?.item.label).toBe('Editor')
    expect(itens.some((item) => item.label === 'Preview')).toBe(false)
    expect(encontrarItemAtivo('/ilha')?.section.label).toBe('Ilha de pizzas')
    expect(encontrarItemAtivo('/ilha/historico')?.item.label).toBe('Histórico')
    expect(encontrarItemAtivo('/orcamentos')?.item.label).toBe('Orçamentos')
    expect(encontrarItemAtivo('/orcamentos/novo')?.item.label).toBe('Novo orçamento')
    expect(encontrarItemAtivo('/settings')?.item.label).toBe('Configurações')
    expect(encontrarItemAtivo('/inexistente')).toBeUndefined()
  })
})
