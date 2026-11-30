import { describe, expect, it } from 'vitest'
import { useLocation } from 'react-router-dom'
import { useConfig } from '@/hooks/useConfig'
import { useOrcamento } from '@/hooks/useOrcamento'
import { obterConfig } from '@/services/config'
import {
  makeConfig,
  makeOrcamento,
  makeState,
  renderWithProviders,
} from '../../helpers'

function Sonda() {
  const { config } = useConfig()
  const { state } = useOrcamento()
  const { pathname } = useLocation()
  return (
    <div>
      <p data-testid="rota">{pathname}</p>
      <p data-testid="empresa">{config.empresa.nomeFantasia}</p>
      <p data-testid="adultos">{state.convidados.adultos}</p>
    </div>
  )
}

describe('renderWithProviders', () => {
  it('monta os dois providers e o MemoryRouter com a rota padrão', () => {
    renderWithProviders(<Sonda />)

    expect(document.body).toHaveTextContent('Maná Pizzas')
    expect(document.body).toHaveTextContent('25')
  })

  it('respeita a rota inicial informada', () => {
    renderWithProviders(<Sonda />, { route: '/history' })
    expect(document.body).toHaveTextContent('/history')
  })

  it('grava a config informada antes de montar e o provider a lê', () => {
    renderWithProviders(<Sonda />, {
      config: {
        empresa: { nomeFantasia: 'Config do teste' },
        editor: { convidadosPadrao: { adultos: 7, criancas0a4: 0, criancas5a9: 0 } },
      },
    })

    expect(document.body).toHaveTextContent('Config do teste')
    expect(document.body).toHaveTextContent('7')
    expect(obterConfig().empresa.nomeFantasia).toBe('Config do teste')
  })
})

describe('fábricas', () => {
  it('makeState faz merge profundo sem mutar o padrão', () => {
    const state = makeState({ convidados: { adultos: 3 }, desconto: { tipo: 'percentual', valor: 10 } })
    expect(state.convidados).toEqual({ adultos: 3, criancas0a4: 0, criancas5a9: 0 })
    expect(state.desconto).toEqual({ tipo: 'percentual', valor: 10 })
    expect(makeState().convidados.adultos).toBe(25)
  })

  it('makeConfig faz merge profundo de seções aninhadas', () => {
    const config = makeConfig({ pdf: { adicionais: { parcelas: 3 } }, validade: { horas: 12 } })
    expect(config.pdf.adicionais.parcelas).toBe(3)
    expect(config.pdf.adicionais.descontoAvista).toBe(0.15)
    expect(config.validade.horas).toBe(12)
  })

  it('makeOrcamento parte de um orçamento completo e aplica sobrescritas', () => {
    const orcamento = makeOrcamento({ id: 'x', cliente: { nome: 'Ana' } })
    expect(orcamento.id).toBe('x')
    expect(orcamento.cliente).toEqual({ nome: 'Ana', whatsapp: '(85) 99999-9999' })
    expect(orcamento.evento.data).toBe('2026-11-15')
  })
})
