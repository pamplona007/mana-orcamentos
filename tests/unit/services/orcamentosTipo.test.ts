import { describe, expect, it } from 'vitest'
import {
  isOrcamentoSalvo,
  normalizarOrcamentoSalvo,
  normalizarTotaisIlha,
} from '@/services/orcamentos'
import { calcularTotais } from '@/utils/calculo'
import { makeOrcamento, makeState } from '../../helpers'

function totaisRodizio() {
  const state = makeState()
  return {
    premium: calcularTotais('premium', state),
    livreBebida: calcularTotais('livre-bebida', state),
    livreSemBebida: calcularTotais('livre-sem-bebida', state),
    unidade: calcularTotais('unidade', state),
  }
}

describe('normalizarOrcamentoSalvo — discriminante tipo', () => {
  it('lê documento antigo sem tipo como rodízio', () => {
    const legado: Record<string, unknown> = { ...makeOrcamento({ id: 'antigo' }) }
    delete legado.tipo
    const normalizado = normalizarOrcamentoSalvo({ ...legado, totais: totaisRodizio() })
    expect(normalizado?.tipo).toBe('rodizio')
    expect(normalizado?.id).toBe('antigo')
    if (normalizado?.tipo !== 'rodizio') throw new Error('esperava rodízio')
    expect(normalizado.convidados.adultos).toBe(25)
  })

  it('normaliza o payload da Ilha preenchendo quantidades ausentes com zero', () => {
    const normalizado = normalizarOrcamentoSalvo({
      id: 'ilha-1',
      criadoEm: '2026-12-01T12:00:00.000Z',
      tipo: 'ilha',
      cliente: { nome: 'Ana', whatsapp: '' },
      evento: { data: '2026-12-20', cidadeBairro: 'Fortaleza', observacoes: '' },
      pagamento: 'pix',
      desconto: { tipo: 'nenhum', valor: 0 },
      ilha: {
        itens: { pizza: 2 },
        pacotes: { lanchinhos: 1 },
        regiaoDeslocamento: 'fortaleza',
      },
      totais: { itens: [] },
    })

    expect(normalizado?.tipo).toBe('ilha')
    if (normalizado?.tipo !== 'ilha') throw new Error('esperava ilha')
    expect(normalizado.ilha.itens.pizza).toBe(2)
    expect(normalizado.ilha.itens.garcom).toBe(0)
    expect(normalizado.ilha.pacotes.lanchinhos).toBe(1)
    expect(normalizado.ilha.pacotes.acaiPremium).toBe(0)
    expect(normalizado.ilha.regiaoDeslocamento).toBe('fortaleza')
  })

  it('cai para "sem deslocamento" quando a região é inválida', () => {
    const normalizado = normalizarOrcamentoSalvo({
      id: 'ilha-2',
      criadoEm: '2026-12-01T12:00:00.000Z',
      tipo: 'ilha',
      cliente: { nome: 'Ana', whatsapp: '' },
      evento: { data: '', cidadeBairro: '', observacoes: '' },
      pagamento: 'pix',
      desconto: { tipo: 'nenhum', valor: 0 },
      ilha: { itens: {}, pacotes: {}, regiaoDeslocamento: 'lua' },
      totais: { itens: [] },
    })
    if (normalizado?.tipo !== 'ilha') throw new Error('esperava ilha')
    expect(normalizado.ilha.regiaoDeslocamento).toBe('nenhuma')
  })

  it('rejeita documentos sem os campos obrigatórios', () => {
    expect(normalizarOrcamentoSalvo(null)).toBeNull()
    expect(normalizarOrcamentoSalvo({ id: 'x' })).toBeNull()
    expect(
      normalizarOrcamentoSalvo({ id: 'x', criadoEm: '2026-01-01', cliente: {}, tipo: 'rodizio' }),
    ).toBeNull()
    expect(isOrcamentoSalvo('texto')).toBe(false)
  })
})


describe('normalizarTotaisIlha — leitura defensiva', () => {
  it('devolve totais zerados quando o objeto é inválido', () => {
    const totais = normalizarTotaisIlha(null)
    expect(totais.itens).toEqual([])
    expect(totais.pacotes).toEqual([])
    expect(totais.totalAvista).toBe(0)
    expect(totais.total).toBe(0)
  })

  it('preenche arrays ausentes e zera números inválidos', () => {
    const totais = normalizarTotaisIlha({
      itens: 'quebrado',
      pacotes: undefined,
      subtotal: 'NaN',
      totalAvista: Number.NaN,
    })
    expect(totais.itens).toEqual([])
    expect(totais.pacotes).toEqual([])
    expect(totais.subtotal).toBe(0)
    expect(totais.totalAvista).toBe(0)
  })

  it('mantém linhas válidas e descarta as inválidas', () => {
    const totais = normalizarTotaisIlha({
      itens: [
        { rotulo: 'Pizza', quantidade: 2, valorUnitario: 35, total: 70 },
        'lixo',
        null,
      ],
      pacotes: [{ rotulo: 'Lanchinhos Maná', quantidade: 1, valorUnitario: 900, total: 900 }],
    })
    expect(totais.itens).toEqual([
      { rotulo: 'Pizza', quantidade: 2, valorUnitario: 35, total: 70 },
    ])
    expect(totais.pacotes).toHaveLength(1)
  })

  it('protege o documento salvo da Ilha com totais corrompidos', () => {
    const normalizado = normalizarOrcamentoSalvo({
      id: 'ilha-x',
      criadoEm: '2026-12-01T12:00:00.000Z',
      tipo: 'ilha',
      cliente: { nome: 'Ana', whatsapp: '' },
      evento: { data: '', cidadeBairro: '', observacoes: '' },
      pagamento: 'pix',
      desconto: { tipo: 'nenhum', valor: 0 },
      ilha: { itens: {}, pacotes: {} },
      totais: { itens: 'quebrado' },
    })
    if (normalizado?.tipo !== 'ilha') throw new Error('esperava ilha')
    expect(normalizado.totais.itens).toEqual([])
    expect(normalizado.totais.pacotes).toEqual([])
    expect(normalizado.totais.totalAvista).toBe(0)
  })
})
