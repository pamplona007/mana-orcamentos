import { describe, expect, it, vi } from 'vitest'
import { buildInitialState, reducer } from '@/contexts/orcamentoReducer'
import { makeConfig, makeState } from '../../helpers'

describe('buildInitialState', () => {
  it('parte dos padrões da config', () => {
    const config = makeConfig({
      editor: {
        convidadosPadrao: { adultos: 40, criancas0a4: 3, criancas5a9: 5 },
        pagamentoPadrao: 'pix',
        deslocamentoPadrao: { ativo: true, valor: 200 },
      },
    })

    expect(buildInitialState(config)).toEqual({
      criadoEm: expect.any(String),
      cliente: { nome: '', whatsapp: '' },
      evento: { data: '', cidadeBairro: '', observacoes: '' },
      convidados: { adultos: 40, criancas0a4: 3, criancas5a9: 5 },
      pagamento: 'pix',
      desconto: { tipo: 'nenhum', valor: 0 },
      deslocamento: { ativo: true, valor: 200 },
    })
  })

  it('com a config default começa com 25 adultos e parcelado', () => {
    const state = buildInitialState(makeConfig())
    expect(state.convidados.adultos).toBe(25)
    expect(state.pagamento).toBe('parcelado')
    expect(state.deslocamento).toEqual({ ativo: false, valor: 150 })
  })
})

describe('reducer', () => {
  const inicial = makeState()

  it('setCriadoEm altera a data-base da validade', () => {
    const novo = reducer(inicial, { type: 'setCriadoEm', criadoEm: '2027-01-01T12:00:00.000Z' })
    expect(novo.criadoEm).toBe('2027-01-01T12:00:00.000Z')
  })

  it('setCliente substitui o cliente', () => {
    const novo = reducer(inicial, {
      type: 'setCliente',
      cliente: { nome: 'Ana', whatsapp: '123' },
    })
    expect(novo.cliente).toEqual({ nome: 'Ana', whatsapp: '123' })
  })

  it('setEvento faz merge parcial', () => {
    const novo = reducer(inicial, {
      type: 'setEvento',
      evento: { cidadeBairro: 'Caucaia' },
    })
    expect(novo.evento.cidadeBairro).toBe('Caucaia')
    expect(novo.evento.data).toBe('')
  })

  it('setConvidados substitui o objeto inteiro', () => {
    const novo = reducer(inicial, {
      type: 'setConvidados',
      convidados: { adultos: 5, criancas0a4: 1, criancas5a9: 2 },
    })
    expect(novo.convidados).toEqual({ adultos: 5, criancas0a4: 1, criancas5a9: 2 })
  })

  it('setPagamento troca a forma de pagamento', () => {
    expect(reducer(inicial, { type: 'setPagamento', pagamento: 'pix' }).pagamento).toBe('pix')
  })

  it('setDesconto faz merge parcial', () => {
    const novo = reducer(inicial, { type: 'setDesconto', desconto: { valor: 12 } })
    expect(novo.desconto).toEqual({ tipo: 'nenhum', valor: 12 })
  })

  it('setDeslocamento faz merge parcial', () => {
    const novo = reducer(inicial, { type: 'setDeslocamento', deslocamento: { ativo: true } })
    expect(novo.deslocamento).toEqual({ ativo: true, valor: 150 })
  })

  it('reset reconstrói a partir da config', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-03T12:00:00.000Z'))
    try {
      const config = makeConfig({
        editor: { convidadosPadrao: { adultos: 7, criancas0a4: 0, criancas5a9: 0 } },
      })
      const alterado = reducer(inicial, {
        type: 'setCliente',
        cliente: { nome: 'X', whatsapp: '' },
      })
      const resetado = reducer(alterado, { type: 'reset', config })
      expect(resetado).toEqual(buildInitialState(config))
    } finally {
      vi.useRealTimers()
    }
  })

  it('load substitui o estado inteiro', () => {
    const carregado = makeState({ cliente: { nome: 'Carregado', whatsapp: '' } })
    const novo = reducer(inicial, { type: 'load', state: carregado })
    expect(novo).toEqual(carregado)
  })

  it('não muta o estado anterior', () => {
    const copia = structuredClone(inicial)
    reducer(inicial, { type: 'setCliente', cliente: { nome: 'X', whatsapp: '' } })
    expect(inicial).toEqual(copia)
  })
})
