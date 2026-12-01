import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Settings } from '@/pages/Settings'
import { useConfig } from '@/hooks/useConfig'
import { useOrcamento } from '@/hooks/useOrcamento'
import { obterConfig } from '@/services/config'
import { makeConfig, renderWithProviders } from '../../helpers'

function Sonda() {
  const { config } = useConfig()
  const { totais } = useOrcamento()
  return (
    <div>
      <p data-testid="total-premium">{totais.premium.total}</p>
      <p data-testid="avista-premium">{totais.premium.totalAvista}</p>
      <p data-testid="nome-empresa">{config.empresa.nomeFantasia}</p>
    </div>
  )
}

function montar() {
  return renderWithProviders(
    <>
      <Settings />
      <Sonda />
    </>,
    { route: '/settings' },
  )
}

// URL.createObjectURL/revokeObjectURL podem não existir no jsdom; guardamos
// os descritores originais para restaurar após cada caso (defineProperty não
// é desfeito por vi.restoreAllMocks) e não vazar estado entre testes.
const DESCRITORES_URL = new Map(
  ['createObjectURL', 'revokeObjectURL'].map((nome) => [
    nome,
    Object.getOwnPropertyDescriptor(URL, nome),
  ]),
)

function stubUrl(nome: 'createObjectURL' | 'revokeObjectURL', valor: unknown) {
  Object.defineProperty(URL, nome, { configurable: true, writable: true, value: valor })
}

afterEach(() => {
  vi.useRealTimers()
  for (const [nome, descritor] of DESCRITORES_URL) {
    if (descritor) Object.defineProperty(URL, nome, descritor)
    else Reflect.deleteProperty(URL, nome)
  }
})

describe('Settings — estrutura', () => {
  it('renderiza o cabeçalho e as seções de configuração', () => {
    montar()

    expect(screen.getByRole('heading', { name: 'Ajustes da pizzaria' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Empresa' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Validade do orçamento' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Padrões do editor' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Preços dos planos' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Adicionais e pagamento' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Mensagem do WhatsApp' })).toBeInTheDocument()
  })

  it('mostra os oito preços configuráveis dos planos', () => {
    montar()

    for (const label of [
      'Premium · parcelado',
      'Premium · à vista',
      'Rodízio livre · parcelado',
      'Rodízio livre · à vista',
      'Sem bebida · parcelado',
      'Sem bebida · à vista',
      'Por unidade · parcelado',
      'Por unidade · à vista',
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
  })
})

describe('Settings — preços refletem no total', () => {
  it('editar o preço parcelado do Premium reflete no total calculado', async () => {
    const user = userEvent.setup()
    montar()

    // 25 adultos × R$ 117,60 = R$ 2.940,00
    expect(screen.getByTestId('total-premium')).toHaveTextContent('2940')

    const campo = screen.getByLabelText('Premium · parcelado')
    await user.clear(campo)
    await user.type(campo, '200')

    // 25 adultos × R$ 200,00 = R$ 5.000,00
    await waitFor(() => expect(screen.getByTestId('total-premium')).toHaveTextContent('5000'))
    expect(obterConfig().pdf.precos.premium.parcelado).toBe(200)
  })

  // Defeito registrado (PAMP-232, item 11): o preço "à vista" configurável é
  // gravado mas nunca usado — totalAvista vem de parcelado × (1 − desconto
  // à vista). Inverter este teste quando a correção chegar.
  it('editar o preço à vista do Premium não muda o total à vista hoje (defeito documentado)', async () => {
    const user = userEvent.setup()
    montar()

    // 25 × 117,60 = 2.940; 2.940 × 0,85 = 2.499
    expect(screen.getByTestId('avista-premium')).toHaveTextContent('2499')

    const campo = screen.getByLabelText('Premium · à vista')
    await user.clear(campo)
    await user.type(campo, '10')

    await waitFor(() => expect(obterConfig().pdf.precos.premium.avista).toBe(10))
    expect(screen.getByTestId('avista-premium')).toHaveTextContent('2499')
  })

  it('editar o desconto à vista reflete no total à vista', async () => {
    const user = userEvent.setup()
    montar()

    const campo = screen.getByLabelText('Desconto à vista (0–1)')
    await user.clear(campo)
    await user.type(campo, '0.5')

    // 2.940 × 0,50 = 1.470
    await waitFor(() => expect(screen.getByTestId('avista-premium')).toHaveTextContent('1470'))
  })
})

describe('Settings — empresa', () => {
  it('editar o nome fantasia persiste na config', async () => {
    const user = userEvent.setup()
    montar()

    const campo = screen.getByLabelText('Nome fantasia')
    await user.clear(campo)
    await user.type(campo, 'Pizzaria Teste')

    expect(obterConfig().empresa.nomeFantasia).toBe('Pizzaria Teste')
    await waitFor(() => expect(screen.getByTestId('nome-empresa')).toHaveTextContent('Pizzaria Teste'))
  })
})

describe('Settings — exportar', () => {
  it('exporta a config atual como JSON', async () => {
    const user = userEvent.setup()
    let blobCapturado: Blob | null = null
    stubUrl(
      'createObjectURL',
      vi.fn((blob: Blob) => {
        blobCapturado = blob
        return 'blob:teste'
      }),
    )
    stubUrl('revokeObjectURL', vi.fn())
    let nomeArquivo = ''
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      nomeArquivo = this.download
    })

    montar()

    await user.click(screen.getByRole('button', { name: 'Exportar' }))

    expect(nomeArquivo).toMatch(/^mana-config-\d{4}-\d{2}-\d{2}\.json$/)
    const json = JSON.parse(await (blobCapturado as unknown as Blob).text())
    expect(json.validade.horas).toBe(48)
    expect(json.empresa.nomeFantasia).toBe('Maná Pizzas & Eventos')
  })
})

describe('Settings — importar', () => {
  function arquivo(conteudo: string) {
    return new File([conteudo], 'config.json', { type: 'application/json' })
  }

  it('importa um JSON válido e mostra a confirmação', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    montar()

    const entrada = screen.getByLabelText('Importar arquivo de configurações')
    const config = makeConfig({
      empresa: { nomeFantasia: 'Pizzaria Importada' },
      validade: { horas: 12 },
    })
    await user.upload(entrada, arquivo(JSON.stringify(config)))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Configurações importadas com sucesso.',
    )
    expect(obterConfig().empresa.nomeFantasia).toBe('Pizzaria Importada')
    expect(obterConfig().validade.horas).toBe(12)
    expect(screen.getByLabelText('Nome fantasia')).toHaveValue('Pizzaria Importada')
  })

  it('avisa quando o arquivo não é um JSON válido', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    montar()

    const entrada = screen.getByLabelText('Importar arquivo de configurações')
    await user.upload(entrada, arquivo('{"'))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível ler o arquivo. Verifique se é um JSON válido.',
    )
    // Config permanece intacta.
    expect(obterConfig().empresa.nomeFantasia).toBe('Maná Pizzas & Eventos')
  })

  it('limpa o input após a importação para permitir reenviar o mesmo arquivo', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    montar()

    const entrada = screen.getByLabelText('Importar arquivo de configurações') as HTMLInputElement
    await user.upload(entrada, arquivo(JSON.stringify(makeConfig())))

    await waitFor(() => expect(entrada.value).toBe(''))
  })
})

describe('Settings — restaurar padrão', () => {
  it('restaura a config padrão após confirmação', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    montar()

    const campo = screen.getByLabelText('Nome fantasia')
    await user.clear(campo)
    await user.type(campo, 'Outra Pizzaria')
    expect(obterConfig().empresa.nomeFantasia).toBe('Outra Pizzaria')

    await user.click(screen.getByRole('button', { name: 'Restaurar padrão' }))

    await waitFor(() =>
      expect(screen.getByLabelText('Nome fantasia')).toHaveValue('Maná Pizzas & Eventos'),
    )
    expect(obterConfig().empresa.nomeFantasia).toBe('Maná Pizzas & Eventos')
  })

  it('não restaura quando o usuário cancela', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    montar()

    await user.click(screen.getByRole('button', { name: 'Restaurar padrão' }))

    expect(screen.getByLabelText('Nome fantasia')).toHaveValue('Maná Pizzas & Eventos')
  })
})
