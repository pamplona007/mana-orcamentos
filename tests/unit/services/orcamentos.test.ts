import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  duplicarOrcamento,
  listarOrcamentos,
  obterOrcamento,
  removerOrcamento,
  salvarOrcamento,
} from '@/services/orcamentos'
import type { TotaisPorPlano } from '@/types/orcamento'
import { makeOrcamento, makeState } from '../../helpers'

const STORAGE_KEY = 'mana-orcamentos:v1'

const totais: TotaisPorPlano = {
  premium: {
    adultosEquivalentes: 25,
    pizzas: 0,
    subtotal: 2940,
    deslocamento: 0,
    descontoAplicado: 0,
    total: 2940,
    totalParcelado: 2940,
    totalAvista: 2499,
    parcela10x: 294,
    ultimaParcela: 294,
    precoPessoaUsado: 117.6,
  },
  livreBebida: {
    adultosEquivalentes: 25,
    pizzas: 0,
    subtotal: 1650,
    deslocamento: 0,
    descontoAplicado: 0,
    total: 1650,
    totalParcelado: 1650,
    totalAvista: 1402.5,
    parcela10x: 165,
    ultimaParcela: 165,
    precoPessoaUsado: 66,
  },
  livreSemBebida: {
    adultosEquivalentes: 25,
    pizzas: 0,
    subtotal: 1470,
    deslocamento: 0,
    descontoAplicado: 0,
    total: 1470,
    totalParcelado: 1470,
    totalAvista: 1249.5,
    parcela10x: 147,
    ultimaParcela: 147,
    precoPessoaUsado: 58.8,
  },
  unidade: {
    adultosEquivalentes: 0,
    pizzas: 15,
    subtotal: 1177.5,
    deslocamento: 0,
    descontoAplicado: 0,
    total: 1177.5,
    totalParcelado: 1177.5,
    totalAvista: 1000.88,
    parcela10x: 117.75,
    ultimaParcela: 117.75,
    precoPessoaUsado: 78.5,
  },
}

function lerStorage(): unknown {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  return raw === null ? null : JSON.parse(raw)
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('salvarOrcamento', () => {
  it('insere um orçamento novo', () => {
    const salvo = salvarOrcamento(makeOrcamento({ id: 'a' }), totais)
    expect(salvo.id).toBe('a')
    expect(obterOrcamento('a')?.totais).toEqual(totais)
    expect(listarOrcamentos()).toHaveLength(1)
  })

  it('atualiza por id em vez de duplicar', () => {
    salvarOrcamento(makeOrcamento({ id: 'a', cliente: { nome: 'Antigo' } }), totais)
    salvarOrcamento(makeOrcamento({ id: 'a', cliente: { nome: 'Novo' } }), totais)

    const todos = listarOrcamentos()
    expect(todos).toHaveLength(1)
    expect(todos[0]?.cliente.nome).toBe('Novo')
  })

  it('mantém orçamentos de ids diferentes', () => {
    salvarOrcamento(makeOrcamento({ id: 'a' }), totais)
    salvarOrcamento(makeOrcamento({ id: 'b' }), totais)
    expect(listarOrcamentos().map((o) => o.id).sort()).toEqual(['a', 'b'])
  })
})

describe('listarOrcamentos', () => {
  it('ordena por criadoEm decrescente', () => {
    salvarOrcamento(makeOrcamento({ id: 'antigo', criadoEm: '2026-01-01T00:00:00.000Z' }), totais)
    salvarOrcamento(makeOrcamento({ id: 'novo', criadoEm: '2026-10-01T00:00:00.000Z' }), totais)
    salvarOrcamento(makeOrcamento({ id: 'meio', criadoEm: '2026-05-01T00:00:00.000Z' }), totais)

    expect(listarOrcamentos().map((o) => o.id)).toEqual(['novo', 'meio', 'antigo'])
  })

  it('devolve lista vazia sem storage', () => {
    expect(listarOrcamentos()).toEqual([])
  })

  it('ignora um storage que não é array', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ nada: true }))
    expect(listarOrcamentos()).toEqual([])
  })

  it('ignora JSON malformado', () => {
    window.localStorage.setItem(STORAGE_KEY, '{ quebrado')
    expect(listarOrcamentos()).toEqual([])
  })

  it('filtra entradas corrompidas e mantém as válidas', () => {
    const valido = { ...makeOrcamento({ id: 'ok' }), totais }
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        valido,
        { id: 'sem-totais', criadoEm: '2026-01-01T00:00:00.000Z', cliente: {} },
        { id: 'sem-cliente', criadoEm: '2026-01-01T00:00:00.000Z', totais: {} },
        null,
        'string',
        42,
      ]),
    )

    const todos = listarOrcamentos()
    expect(todos).toHaveLength(1)
    expect(todos[0]?.id).toBe('ok')
  })
})

describe('obterOrcamento', () => {
  it('devolve null para id inexistente', () => {
    expect(obterOrcamento('nao-existe')).toBeNull()
  })

  it('devolve o orçamento salvo', () => {
    salvarOrcamento(makeOrcamento({ id: 'a', cliente: { nome: 'Maria' } }), totais)
    expect(obterOrcamento('a')?.cliente.nome).toBe('Maria')
  })
})

describe('removerOrcamento', () => {
  it('remove apenas o id informado', () => {
    salvarOrcamento(makeOrcamento({ id: 'a' }), totais)
    salvarOrcamento(makeOrcamento({ id: 'b' }), totais)
    removerOrcamento('a')
    expect(listarOrcamentos().map((o) => o.id)).toEqual(['b'])
  })

  it('não falha ao remover id inexistente', () => {
    expect(() => removerOrcamento('nao-existe')).not.toThrow()
  })

  // Regressão (PAMP-262 / PAMP-232 item 9): sem remoção não há escrita.
  it('não reescreve o localStorage ao remover um id inexistente', () => {
    salvarOrcamento(makeOrcamento({ id: 'a' }), totais)
    const setItem = vi.spyOn(Storage.prototype, 'setItem')

    removerOrcamento('nao-existe')

    expect(setItem).not.toHaveBeenCalled()
    expect(listarOrcamentos().map((o) => o.id)).toEqual(['a'])
  })
})

describe('duplicarOrcamento', () => {
  it('cria uma cópia com id novo e sufixo "(cópia)"', () => {
    salvarOrcamento(makeOrcamento({ id: 'a', cliente: { nome: 'Maria' } }), totais)

    const copia = duplicarOrcamento('a')

    expect(copia).not.toBeNull()
    expect(copia?.id).not.toBe('a')
    expect(copia?.cliente.nome).toBe('Maria (cópia)')
    expect(listarOrcamentos()).toHaveLength(2)
    expect(obterOrcamento('a')?.cliente.nome).toBe('Maria')
  })

  it('atualiza criadoEm da cópia', () => {
    salvarOrcamento(makeOrcamento({ id: 'a', criadoEm: '2020-01-01T00:00:00.000Z' }), totais)
    const copia = duplicarOrcamento('a')
    expect(copia?.criadoEm).not.toBe('2020-01-01T00:00:00.000Z')
  })

  it('devolve null quando o original não existe', () => {
    expect(duplicarOrcamento('nao-existe')).toBeNull()
  })

  it('copia o estado calculado', () => {
    const original = makeOrcamento({ id: 'a' })
    salvarOrcamento(original, totais)
    const copia = duplicarOrcamento('a')
    if (copia?.tipo !== 'rodizio') throw new Error('esperava um orçamento de rodízio')
    expect(copia.convidados).toEqual(original.convidados)
    expect(copia.desconto).toEqual(original.desconto)
  })

  it('cópia da cópia acumula o sufixo', () => {
    salvarOrcamento(makeOrcamento({ id: 'a', cliente: { nome: 'Maria' } }), totais)
    const copia = duplicarOrcamento('a')
    const segunda = duplicarOrcamento(copia!.id)
    expect(segunda?.cliente.nome).toBe('Maria (cópia) (cópia)')
  })
})

describe('estado vindo do editor', () => {
  it('persiste o payload montado a partir de makeState', () => {
    const state = makeState({ cliente: { nome: 'João', whatsapp: '85' } })
    salvarOrcamento(makeOrcamento({ id: 'x', ...state }), totais)
    const lido = obterOrcamento('x')
    expect(lido?.cliente.nome).toBe('João')
    if (lido?.tipo !== 'rodizio') throw new Error('esperava um orçamento de rodízio')
    expect(lido.convidados.adultos).toBe(25)
    expect(lerStorage()).toHaveLength(1)
  })
})
