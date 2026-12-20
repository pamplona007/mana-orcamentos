import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  duplicarOrcamento,
  listarOrcamentos,
  normalizarOrcamentoSalvo,
  normalizarTotaisIlha,
  obterOrcamento,
  removerOrcamento,
  salvarOrcamento,
} from '@/services/orcamentos'
import type { TotaisIlha, TotaisPorPlano } from '@/types/orcamento'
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
    totalAvista: 2940,
    precoPessoaUsado: 117.6,
  },
  livreBebida: {
    adultosEquivalentes: 25,
    pizzas: 0,
    subtotal: 1650,
    deslocamento: 0,
    descontoAplicado: 0,
    total: 1650,
    totalAvista: 1650,
    precoPessoaUsado: 66,
  },
  livreSemBebida: {
    adultosEquivalentes: 25,
    pizzas: 0,
    subtotal: 1470,
    deslocamento: 0,
    descontoAplicado: 0,
    total: 1470,
    totalAvista: 1470,
    precoPessoaUsado: 58.8,
  },
  unidade: {
    adultosEquivalentes: 0,
    pizzas: 15,
    subtotal: 1177.5,
    deslocamento: 0,
    descontoAplicado: 0,
    total: 1177.5,
    totalAvista: 1177.5,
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

const totaisIlha: TotaisIlha = {
  itens: [{ rotulo: 'Pizza', quantidade: 2, valorUnitario: 35, total: 70 }],
  pacotes: [],
  subtotal: 70,
  deslocamento: 60,
  descontoAplicado: 0,
  total: 130,
  totalAvista: 130,
}

function documentoIlha(totaisDoDocumento: unknown): Record<string, unknown> {
  return {
    id: 'ilha-1',
    criadoEm: '2026-12-01T12:00:00.000Z',
    tipo: 'ilha',
    cliente: { nome: 'Ana', whatsapp: '' },
    evento: { data: '2026-12-20', cidadeBairro: 'Fortaleza', observacoes: '' },
    pagamento: 'pix',
    desconto: { tipo: 'nenhum', valor: 0 },
    ilha: { itens: { pizza: 2 }, pacotes: {}, regiaoDeslocamento: 'fortaleza' },
    totais: totaisDoDocumento,
  }
}

describe('totais da Ilha — sem parcelamento (PAMP-329)', () => {
  it('normaliza no shape novo, sem campos de parcelamento', () => {
    const normalizado = normalizarTotaisIlha(totaisIlha)
    expect(normalizado).toEqual(totaisIlha)
    expect(normalizado).not.toHaveProperty('totalParcelado')
    expect(normalizado).not.toHaveProperty('parcela10x')
    expect(normalizado).not.toHaveProperty('ultimaParcela')
  })

  it('preserva a descrição da bebida livre congelada no orçamento', () => {
    const comDescricao: TotaisIlha = {
      ...totaisIlha,
      itens: [
        {
          rotulo: 'Bebida livre',
          quantidade: 21,
          valorUnitario: 8,
          total: 308,
          detalhe: 'Até 20 convidados: R$ 300,00 + 1 convidado a mais × R$ 8,00',
        },
      ],
    }
    expect(normalizarTotaisIlha(comDescricao).itens).toEqual(comDescricao.itens)
  })

  it('abre um documento antigo com os campos de parcelamento sem erro e sem NaN', () => {
    const antigo = {
      ...totaisIlha,
      totalAvista: 110.5,
      totalParcelado: 130,
      parcela10x: 13,
      ultimaParcela: 13,
    }
    const normalizado = normalizarOrcamentoSalvo(documentoIlha(antigo))

    expect(normalizado?.tipo).toBe('ilha')
    if (normalizado?.tipo !== 'ilha') throw new Error('esperava um orçamento da Ilha')
    expect(normalizado.totais).toEqual({ ...totaisIlha, totalAvista: 110.5 })
    expect(normalizado.totais).not.toHaveProperty('parcela10x')
    for (const valor of Object.values(normalizado.totais)) {
      if (typeof valor === 'number') expect(Number.isNaN(valor)).toBe(false)
    }
  })

  it('abre um documento da Ilha sem totais de parcelamento e sem valor à vista salvo', () => {
    const normalizado = normalizarOrcamentoSalvo(documentoIlha({ itens: [], total: 130 }))
    if (normalizado?.tipo !== 'ilha') throw new Error('esperava um orçamento da Ilha')
    expect(normalizado.totais.total).toBe(130)
    expect(normalizado.totais.totalAvista).toBe(0)
  })
})

describe('totais do rodízio — sem parcelamento (PAMP-330)', () => {
  it('abre um documento antigo com os campos de parcelamento sem erro e sem NaN', () => {
    const antigo = {
      ...makeOrcamento({ id: 'rodizio-antigo' }),
      totais: {
        ...totais,
        premium: {
          ...totais.premium,
          totalParcelado: 2940,
          parcela10x: 294,
          ultimaParcela: 294,
        },
      },
    }

    const normalizado = normalizarOrcamentoSalvo(antigo)

    expect(normalizado?.tipo).toBe('rodizio')
    if (normalizado?.tipo !== 'rodizio') throw new Error('esperava um orçamento de rodízio')
    expect(normalizado.totais.premium.totalAvista).toBe(2940)
    for (const plano of Object.values(normalizado.totais)) {
      for (const valor of Object.values(plano)) {
        if (typeof valor === 'number') expect(Number.isNaN(valor)).toBe(false)
      }
    }
  })
})
