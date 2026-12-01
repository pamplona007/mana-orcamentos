import { describe, expect, it } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfigProvider } from '@/contexts/ConfigProvider'
import { OrcamentoProvider } from '@/contexts/OrcamentoProvider'
import { useConfig } from '@/hooks/useConfig'
import { useOrcamento } from '@/hooks/useOrcamento'
import { obterConfig, salvarConfig } from '@/services/config'
import { CONFIG_DEFAULT } from '@/types/config'

function ConsumidorConfig() {
  const { config, setValidade, importar, exportar, reset } = useConfig()
  return (
    <div>
      <p data-testid="horas">{config.validade.horas}</p>
      <p data-testid="nome">{config.empresa.nomeFantasia}</p>
      <button onClick={() => setValidade({ horas: 12 })}>validade 12</button>
      <button
        onClick={() => {
          importar(JSON.stringify({ empresa: { nomeFantasia: 'Importada' } }))
        }}
      >
        importar
      </button>
      <button
        onClick={() => {
          document.title = exportar()
        }}
      >
        exportar
      </button>
      <button onClick={reset}>reset</button>
    </div>
  )
}

function ConsumidorOrcamento() {
  const { state, setConvidados, totais, load, reset, toOrcamento } = useOrcamento()
  return (
    <div>
      <p data-testid="adultos">{state.convidados.adultos}</p>
      <p data-testid="nome-cliente">{state.cliente.nome}</p>
      <p data-testid="total-premium">{totais.premium.total}</p>
      <button onClick={() => setConvidados({ adultos: 10, criancas0a4: 0, criancas5a9: 0 })}>
        dez adultos
      </button>
      <button
        onClick={() =>
          load({
            criadoEm: '2026-10-03T12:00:00.000Z',
            cliente: { nome: 'Carregado', whatsapp: '' },
            evento: { data: '', cidadeBairro: '', observacoes: '' },
            convidados: { adultos: 5, criancas0a4: 0, criancas5a9: 0 },
            pagamento: 'pix',
            desconto: { tipo: 'nenhum', valor: 0 },
            deslocamento: { ativo: false, valor: 0 },
          })
        }
      >
        carregar
      </button>
      <button onClick={reset}>reset</button>
      <button
        onClick={() => {
          document.title = toOrcamento('id-fixo').id
        }}
      >
        montar orçamento
      </button>
    </div>
  )
}

describe('hooks fora do provider', () => {
  it('useConfig lança erro explicativo', () => {
    expect(() => render(<ConsumidorConfig />)).toThrow(/must be used within ConfigProvider/)
  })

  it('useOrcamento lança erro explicativo', () => {
    expect(() => render(<ConsumidorOrcamento />)).toThrow(
      /must be used within OrcamentoProvider/,
    )
  })
})

describe('ConfigProvider', () => {
  it('inicializa com a config do storage', () => {
    salvarConfig({ ...CONFIG_DEFAULT, validade: { horas: 24 } })
    render(
      <ConfigProvider>
        <ConsumidorConfig />
      </ConfigProvider>,
    )
    expect(screen.getByTestId('horas')).toHaveTextContent('24')
  })

  it('setValidade atualiza o estado e persiste no localStorage', async () => {
    const user = userEvent.setup()
    render(
      <ConfigProvider>
        <ConsumidorConfig />
      </ConfigProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'validade 12' }))

    expect(screen.getByTestId('horas')).toHaveTextContent('12')
    expect(obterConfig().validade.horas).toBe(12)
  })

  it('importar aplica a config sanitizada e persiste', async () => {
    const user = userEvent.setup()
    render(
      <ConfigProvider>
        <ConsumidorConfig />
      </ConfigProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'importar' }))

    expect(screen.getByTestId('nome')).toHaveTextContent('Importada')
    expect(obterConfig().empresa.nomeFantasia).toBe('Importada')
  })

  it('exportar devolve o JSON da config atual', async () => {
    const user = userEvent.setup()
    render(
      <ConfigProvider>
        <ConsumidorConfig />
      </ConfigProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'validade 12' }))
    await user.click(screen.getByRole('button', { name: 'exportar' }))

    expect(JSON.parse(document.title).validade.horas).toBe(12)
  })

  it('reset volta ao default', async () => {
    const user = userEvent.setup()
    salvarConfig({ ...CONFIG_DEFAULT, validade: { horas: 5 } })
    render(
      <ConfigProvider>
        <ConsumidorConfig />
      </ConfigProvider>,
    )

    expect(screen.getByTestId('horas')).toHaveTextContent('5')
    await user.click(screen.getByRole('button', { name: 'reset' }))

    expect(screen.getByTestId('horas')).toHaveTextContent('48')
    expect(obterConfig().validade.horas).toBe(48)
  })

  // Regressão (PAMP-232 #10): exportar lê o storage e não deve trocar de
  // identidade quando a config em memória muda (dependência desnecessária).
  it('mantém a identidade de exportar após mudanças na config', async () => {
    const user = userEvent.setup()
    const referencias: Array<() => string> = []

    function SondaExportar() {
      const { exportar, setValidade } = useConfig()
      referencias.push(exportar)
      return <button onClick={() => setValidade({ horas: 12 })}>mudar validade</button>
    }

    render(
      <ConfigProvider>
        <SondaExportar />
      </ConfigProvider>,
    )

    const antes = referencias[referencias.length - 1]
    await user.click(screen.getByRole('button', { name: 'mudar validade' }))
    const depois = referencias[referencias.length - 1]

    expect(depois).toBe(antes)
  })

  it('sincroniza a config quando outra aba dispara o evento storage', async () => {
    render(
      <ConfigProvider>
        <ConsumidorConfig />
      </ConfigProvider>,
    )

    expect(screen.getByTestId('horas')).toHaveTextContent('48')

    await act(async () => {
      salvarConfig({ ...CONFIG_DEFAULT, validade: { horas: 6 } })
      window.dispatchEvent(new StorageEvent('storage', { key: 'mana-config:v1' }))
    })

    await waitFor(() => expect(screen.getByTestId('horas')).toHaveTextContent('6'))
  })

  it('ignora o evento storage de outra chave', async () => {
    render(
      <ConfigProvider>
        <ConsumidorConfig />
      </ConfigProvider>,
    )

    await act(async () => {
      salvarConfig({ ...CONFIG_DEFAULT, validade: { horas: 6 } })
      window.dispatchEvent(new StorageEvent('storage', { key: 'outra-chave' }))
    })

    expect(screen.getByTestId('horas')).toHaveTextContent('48')
  })
})

describe('OrcamentoProvider', () => {
  it('calcula os totais iniciais a partir da config', () => {
    render(
      <ConfigProvider>
        <OrcamentoProvider>
          <ConsumidorOrcamento />
        </OrcamentoProvider>
      </ConfigProvider>,
    )
    expect(screen.getByTestId('adultos')).toHaveTextContent('25')
    expect(screen.getByTestId('total-premium')).toHaveTextContent('2940')
  })

  it('recalcula os totais ao alterar os convidados', async () => {
    const user = userEvent.setup()
    render(
      <ConfigProvider>
        <OrcamentoProvider>
          <ConsumidorOrcamento />
        </OrcamentoProvider>
      </ConfigProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'dez adultos' }))

    expect(screen.getByTestId('adultos')).toHaveTextContent('10')
    expect(screen.getByTestId('total-premium')).toHaveTextContent('1176')
  })

  it('load substitui o estado inteiro', async () => {
    const user = userEvent.setup()
    render(
      <ConfigProvider>
        <OrcamentoProvider>
          <ConsumidorOrcamento />
        </OrcamentoProvider>
      </ConfigProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'carregar' }))

    expect(screen.getByTestId('nome-cliente')).toHaveTextContent('Carregado')
    expect(screen.getByTestId('adultos')).toHaveTextContent('5')
  })

  it('reset volta aos padrões da config', async () => {
    const user = userEvent.setup()
    render(
      <ConfigProvider>
        <OrcamentoProvider>
          <ConsumidorOrcamento />
        </OrcamentoProvider>
      </ConfigProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'dez adultos' }))
    await user.click(screen.getByRole('button', { name: 'reset' }))

    expect(screen.getByTestId('adultos')).toHaveTextContent('25')
  })

  it('toOrcamento usa o id informado e monta o payload', async () => {
    const user = userEvent.setup()
    render(
      <ConfigProvider>
        <OrcamentoProvider>
          <ConsumidorOrcamento />
        </OrcamentoProvider>
      </ConfigProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'montar orçamento' }))
    expect(document.title).toBe('id-fixo')
  })

  // Regressão (PAMP-232 #17): toOrcamento não pode ser recriado a cada render
  // se o estado do orçamento não mudou (o PDF re-renderizaria à toa).
  it('mantém a identidade de toOrcamento quando só a config muda', async () => {
    const user = userEvent.setup()
    const referencias: Array<(id?: string) => { id: string }> = []

    function SondaToOrcamento() {
      const { setValidade } = useConfig()
      const { toOrcamento } = useOrcamento()
      referencias.push(toOrcamento)
      return <button onClick={() => setValidade({ horas: 12 })}>mudar validade</button>
    }

    render(
      <ConfigProvider>
        <OrcamentoProvider>
          <SondaToOrcamento />
        </OrcamentoProvider>
      </ConfigProvider>,
    )

    const antes = referencias[referencias.length - 1]
    await user.click(screen.getByRole('button', { name: 'mudar validade' }))
    const depois = referencias[referencias.length - 1]

    expect(depois).toBe(antes)
  })

  it('usa o default quando não há ConfigProvider acima', () => {
    render(
      <OrcamentoProvider>
        <ConsumidorOrcamento />
      </OrcamentoProvider>,
    )
    expect(screen.getByTestId('total-premium')).toHaveTextContent('2940')
  })
})
