import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
  banco: { nome: 'db-firestore' },
}))

vi.mock('@/lib/firebase', () => ({ firebase: { db: mocks.banco } }))

vi.mock('firebase/firestore', () => ({
  collection: mocks.collection,
  doc: mocks.doc,
  getDoc: mocks.getDoc,
  getDocs: mocks.getDocs,
  setDoc: mocks.setDoc,
  deleteDoc: mocks.deleteDoc,
}))

import {
  CHAVE_MIGRADO,
  criarServicoOrcamentosE2E,
  criarServicoOrcamentosFirestore,
  usarFirestoreE2E,
} from '@/services/firestoreOrcamentos'
import { salvarOrcamento, type OrcamentoSalvo } from '@/services/orcamentos'
import { calcularTotais } from '@/utils/calculo'
import type { OrcamentoRodizio, TotaisPorPlano } from '@/types/orcamento'
import { makeOrcamento, makeState } from '../../helpers'

function totaisDe(orcamento: OrcamentoRodizio): TotaisPorPlano {
  const state = makeState({
    convidados: orcamento.convidados,
    desconto: orcamento.desconto,
    deslocamento: orcamento.deslocamento,
    pagamento: orcamento.pagamento,
  })
  return {
    premium: calcularTotais('premium', state),
    livreBebida: calcularTotais('livre-bebida', state),
    livreSemBebida: calcularTotais('livre-sem-bebida', state),
    unidade: calcularTotais('unidade', state),
  }
}

function salvo(overrides: Parameters<typeof makeOrcamento>[0] = {}): OrcamentoSalvo {
  const orcamento = makeOrcamento(overrides)
  return { ...orcamento, totais: totaisDe(orcamento) }
}

function documento(id: string, dados: OrcamentoSalvo) {
  return { id, data: () => ({ ...dados }) }
}

beforeEach(() => {
  window.localStorage.clear()
  mocks.collection.mockReset()
  mocks.doc.mockReset()
  mocks.getDoc.mockReset()
  mocks.getDocs.mockReset()
  mocks.setDoc.mockReset()
  mocks.deleteDoc.mockReset()

  mocks.collection.mockImplementation(
    (_db: unknown, _u: string, uid: string) => `col:${uid}`,
  )
  mocks.doc.mockImplementation(
    (_db: unknown, _u: string, uid: string, _o: string, id: string) => `doc:${uid}:${id}`,
  )
  mocks.setDoc.mockResolvedValue(undefined)
  mocks.deleteDoc.mockResolvedValue(undefined)
})

describe('criarServicoOrcamentosFirestore — isolamento por uid', () => {
  it('lista apenas a coleção users/{uid}/orcamentos', async () => {
    mocks.getDocs.mockResolvedValue({ docs: [] })
    const servico = criarServicoOrcamentosFirestore()

    await servico.listar('uid-a')

    expect(mocks.collection).toHaveBeenCalledWith(
      mocks.banco,
      'users',
      'uid-a',
      'orcamentos',
    )
    expect(mocks.getDocs).toHaveBeenCalledWith('col:uid-a')
  })

  it('usa coleções diferentes para usuários diferentes', async () => {
    mocks.getDocs.mockResolvedValue({ docs: [] })
    const servico = criarServicoOrcamentosFirestore()

    await servico.listar('uid-a')
    await servico.listar('uid-b')

    expect(mocks.collection.mock.calls.map((c) => c[2])).toEqual(['uid-a', 'uid-b'])
  })

  it('lê e grava sempre sob o uid informado', async () => {
    mocks.getDoc.mockResolvedValue({ exists: () => false })
    const servico = criarServicoOrcamentosFirestore()

    await servico.obter('uid-a', 'orc-1')

    expect(mocks.doc).toHaveBeenCalledWith(mocks.banco, 'users', 'uid-a', 'orcamentos', 'orc-1')
  })
})

describe('criarServicoOrcamentosFirestore — CRUD', () => {
  it('salva com setDoc no documento users/{uid}/orcamentos/{id}', async () => {
    const orcamento = salvo({ id: 'orc-1' })
    const servico = criarServicoOrcamentosFirestore()

    const resultado = await servico.salvar('uid-a', orcamento)

    expect(mocks.doc).toHaveBeenCalledWith(mocks.banco, 'users', 'uid-a', 'orcamentos', 'orc-1')
    expect(mocks.setDoc).toHaveBeenCalledWith('doc:uid-a:orc-1', orcamento)
    expect(resultado).toBe(orcamento)
  })

  it('lista os documentos ordenados por criadoEm decrescente', async () => {
    const antigo = salvo({ id: 'antigo', criadoEm: '2026-01-01T00:00:00.000Z' })
    const novo = salvo({ id: 'novo', criadoEm: '2026-10-01T00:00:00.000Z' })
    mocks.getDocs.mockResolvedValue({
      docs: [documento('antigo', antigo), documento('novo', novo)],
    })
    const servico = criarServicoOrcamentosFirestore()

    const lista = await servico.listar('uid-a')

    expect(lista.map((o) => o.id)).toEqual(['novo', 'antigo'])
    expect(lista[0]?.totais).toEqual(novo.totais)
  })

  it('ignora documentos malformados na leitura', async () => {
    const valido = salvo({ id: 'ok' })
    mocks.getDocs.mockResolvedValue({
      docs: [
        documento('ok', valido),
        { id: 'ruim', data: () => ({ criadoEm: '2026-01-01T00:00:00.000Z' }) },
        { id: 'nulo', data: () => null },
      ],
    })
    const servico = criarServicoOrcamentosFirestore()

    const lista = await servico.listar('uid-a')

    expect(lista.map((o) => o.id)).toEqual(['ok'])
  })

  it('obter devolve null para documento malformado', async () => {
    mocks.getDoc.mockResolvedValue({
      exists: () => true,
      id: 'ruim',
      data: () => ({ criadoEm: '2026-01-01T00:00:00.000Z' }),
    })
    const servico = criarServicoOrcamentosFirestore()

    await expect(servico.obter('uid-a', 'ruim')).resolves.toBeNull()
  })

  it('obter devolve null quando o documento não existe', async () => {
    mocks.getDoc.mockResolvedValue({ exists: () => false })
    const servico = criarServicoOrcamentosFirestore()

    await expect(servico.obter('uid-a', 'sumiu')).resolves.toBeNull()
  })

  it('obter devolve o orçamento com o id do documento', async () => {
    const orcamento = salvo({ id: 'orc-1', cliente: { nome: 'Maria' } })
    mocks.getDoc.mockResolvedValue({ exists: () => true, id: 'orc-1', data: () => orcamento })
    const servico = criarServicoOrcamentosFirestore()

    const lido = await servico.obter('uid-a', 'orc-1')

    expect(lido?.id).toBe('orc-1')
    expect(lido?.cliente.nome).toBe('Maria')
  })

  it('remove com deleteDoc no documento certo', async () => {
    const servico = criarServicoOrcamentosFirestore()

    await servico.remover('uid-a', 'orc-1')

    expect(mocks.doc).toHaveBeenCalledWith(mocks.banco, 'users', 'uid-a', 'orcamentos', 'orc-1')
    expect(mocks.deleteDoc).toHaveBeenCalledWith('doc:uid-a:orc-1')
  })

  it('duplica criando um documento novo com sufixo "(cópia)"', async () => {
    const original = salvo({ id: 'orc-1', cliente: { nome: 'Maria' } })
    mocks.getDoc.mockResolvedValue({ exists: () => true, id: 'orc-1', data: () => original })
    const servico = criarServicoOrcamentosFirestore()

    const copia = await servico.duplicar('uid-a', 'orc-1')

    expect(copia?.id).not.toBe('orc-1')
    expect(copia?.cliente.nome).toBe('Maria (cópia)')
    expect(copia?.criadoEm).not.toBe(original.criadoEm)
    expect(mocks.setDoc).toHaveBeenCalledWith(`doc:uid-a:${copia?.id}`, copia)
  })

  it('duplicar devolve null quando o original não existe', async () => {
    mocks.getDoc.mockResolvedValue({ exists: () => false })
    const servico = criarServicoOrcamentosFirestore()

    await expect(servico.duplicar('uid-a', 'sumiu')).resolves.toBeNull()
    expect(mocks.setDoc).not.toHaveBeenCalled()
  })
})

describe('migração do localStorage legado', () => {
  it('importa cada orçamento local uma vez e marca o navegador', async () => {
    salvarOrcamento(makeOrcamento({ id: 'a' }), totaisDe(makeOrcamento({ id: 'a' })))
    salvarOrcamento(makeOrcamento({ id: 'b' }), totaisDe(makeOrcamento({ id: 'b' })))
    const servico = criarServicoOrcamentosFirestore()

    const importados = await servico.migrarLocais('uid-a')

    expect(importados).toBe(2)
    expect(mocks.setDoc).toHaveBeenCalledTimes(2)
    expect(window.localStorage.getItem(CHAVE_MIGRADO)).toBe('uid-a')
  })

  it('não reimporta depois de marcado (evita duplicar e ressuscitar excluídos)', async () => {
    window.localStorage.setItem(CHAVE_MIGRADO, 'uid-a')
    salvarOrcamento(makeOrcamento({ id: 'a' }), totaisDe(makeOrcamento({ id: 'a' })))
    const servico = criarServicoOrcamentosFirestore()

    const importados = await servico.migrarLocais('uid-b')

    expect(importados).toBe(0)
    expect(mocks.setDoc).not.toHaveBeenCalled()
  })

  it('não marca o navegador quando não há orçamentos locais', async () => {
    const servico = criarServicoOrcamentosFirestore()

    const importados = await servico.migrarLocais('uid-a')

    expect(importados).toBe(0)
    expect(window.localStorage.getItem(CHAVE_MIGRADO)).toBeNull()
  })
})

describe('criarServicoOrcamentosE2E', () => {
  it('salva, lista e remove no localStorage escopado por uid', async () => {
    const servico = criarServicoOrcamentosE2E()
    const orcamento = salvo({ id: 'orc-1' })

    await servico.salvar('uid-a', orcamento)
    expect(await servico.listar('uid-a')).toHaveLength(1)
    expect(await servico.listar('uid-b')).toHaveLength(0)

    await servico.remover('uid-a', 'orc-1')
    expect(await servico.listar('uid-a')).toHaveLength(0)
  })

  it('duplica e mantém persistência entre instâncias (reload)', async () => {
    const servico = criarServicoOrcamentosE2E()
    await servico.salvar('uid-a', salvo({ id: 'orc-1', cliente: { nome: 'Maria' } }))

    const copia = await servico.duplicar('uid-a', 'orc-1')
    expect(copia?.cliente.nome).toBe('Maria (cópia)')

    expect(await criarServicoOrcamentosE2E().listar('uid-a')).toHaveLength(2)
  })

  it('não migra nada (a própria implementação já é o armazenamento)', async () => {
    await expect(criarServicoOrcamentosE2E().migrarLocais('uid-a')).resolves.toBe(0)
  })
})

describe('seleção do serviço', () => {
  it('liga o stub E2E só com DEV e a flag', () => {
    expect(usarFirestoreE2E({ DEV: true, VITE_FIRESTORE_E2E: 'true' })).toBe(true)
    expect(usarFirestoreE2E({ DEV: true, VITE_FIRESTORE_E2E: 'false' })).toBe(false)
    expect(usarFirestoreE2E({ DEV: false, VITE_FIRESTORE_E2E: 'true' })).toBe(false)
    expect(usarFirestoreE2E({ DEV: true, PROD: true, VITE_FIRESTORE_E2E: 'true' })).toBe(false)
    expect(usarFirestoreE2E({})).toBe(false)
  })
})
