import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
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
      <p data-testid="validade-horas">{config.validade.horas}</p>
      <p data-testid="adultos-padrao">{config.editor.convidadosPadrao.adultos}</p>
      <p data-testid="pagamento-padrao">{config.editor.pagamentoPadrao}</p>
      <p data-testid="deslocamento-padrao">{String(config.editor.deslocamentoPadrao.ativo)}</p>
      <p data-testid="capa-titulo">{config.pdf.capa.sobreTitulo}</p>
      <p data-testid="capa-promessa-1">{config.pdf.capa.promessas[0]?.titulo ?? ''}</p>
      <p data-testid="cardapio-salgados">{config.pdf.cardapio.salgadosCustomizados.join('|')}</p>
      <p data-testid="adicionais-entrada">{config.pdf.adicionais.entrada}</p>
      <p data-testid="adicionais-parcelas">{config.pdf.adicionais.parcelas}</p>
      <p data-testid="adicionais-km">{config.pdf.adicionais.limiteKmDeslocamento}</p>
      <p data-testid="whatsapp-template">{config.whatsapp.template}</p>
      <p data-testid="ilha-pizza">{config.pdf.ilha.itens.pizza}</p>
      <p data-testid="ilha-deslocamento">{config.pdf.ilha.deslocamento.fortaleza}</p>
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

  // Decisão PAMP-267 #1: o preço Pix é derivado do percentual global; os
  // antigos campos "à vista" por plano deixaram de existir.
  it('mostra só os quatro preços de tabela (parcelado)', () => {
    montar()

    for (const label of ['Premium', 'Rodízio livre', 'Sem bebida', 'Por unidade']) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
    expect(screen.queryByLabelText(/· à vista/)).not.toBeInTheDocument()
  })
})

describe('Settings — preços refletem no total', () => {
  it('editar o preço parcelado do Premium reflete no total calculado', async () => {
    const user = userEvent.setup()
    montar()

    // 25 adultos × R$ 117,60 = R$ 2.940,00
    expect(screen.getByTestId('total-premium')).toHaveTextContent('2940')

    const campo = screen.getByLabelText('Premium')
    await user.clear(campo)
    await user.type(campo, '200')

    // 25 adultos × R$ 200,00 = R$ 5.000,00
    await waitFor(() => expect(screen.getByTestId('total-premium')).toHaveTextContent('5000'))
    expect(obterConfig().pdf.precos.premium.parcelado).toBe(200)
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

describe('Settings — empresa, valor inválido barrado', () => {
  it('não persiste um e-mail inválido e mostra o erro do schema', async () => {
    const user = userEvent.setup()
    montar()

    const campo = screen.getByLabelText('E-mail')
    await user.clear(campo)
    await user.type(campo, 'sem-arroba')

    expect(await screen.findByRole('alert')).toHaveTextContent('Informe um e-mail válido')
    expect(obterConfig().empresa.email).toBe('')
  })
})

describe('Settings — validade', () => {
  it('editar a validade persiste na config e reflete na tela', async () => {
    montar()

    const campo = screen.getByLabelText('Validade (em horas)')
    fireEvent.change(campo, { target: { value: '12' } })

    await waitFor(() => expect(obterConfig().validade.horas).toBe(12))
    expect(screen.getByTestId('validade-horas')).toHaveTextContent('12')
  })

  it('respeita o mínimo de 1 hora definido no schema', async () => {
    montar()

    const campo = screen.getByLabelText('Validade (em horas)')
    fireEvent.change(campo, { target: { value: '0' } })

    await waitFor(() => expect(obterConfig().validade.horas).toBe(1))
  })
})

describe('Settings — padrões do editor', () => {
  it('editar convidados, pagamento e deslocamento padrão persiste na config', async () => {
    const user = userEvent.setup()
    montar()

    const adultos = screen.getByLabelText('Adultos')
    await user.clear(adultos)
    await user.type(adultos, '40')
    await waitFor(() => expect(obterConfig().editor.convidadosPadrao.adultos).toBe(40))

    await user.selectOptions(screen.getByLabelText('Pagamento padrão'), 'pix')
    await waitFor(() => expect(obterConfig().editor.pagamentoPadrao).toBe('pix'))

    const c0a4 = screen.getByLabelText('Crianças 0–4')
    fireEvent.change(c0a4, { target: { value: '3' } })

    const c5a9 = screen.getByLabelText('Crianças 5–9')
    fireEvent.change(c5a9, { target: { value: '2' } })

    await user.click(screen.getByRole('checkbox', { name: /Ativar por padrão/ }))

    const valorDeslocamento = screen.getByLabelText('Valor do deslocamento (R$)')
    fireEvent.change(valorDeslocamento, { target: { value: '200' } })

    await waitFor(() =>
      expect(screen.getByTestId('adultos-padrao')).toHaveTextContent('40'),
    )
    expect(screen.getByTestId('pagamento-padrao')).toHaveTextContent('pix')
    expect(obterConfig().editor.convidadosPadrao).toEqual({
      adultos: 40,
      criancas0a4: 3,
      criancas5a9: 2,
    })
    expect(obterConfig().editor.deslocamentoPadrao).toEqual({ ativo: true, valor: 200 })
    expect(screen.getByTestId('deslocamento-padrao')).toHaveTextContent('true')
  })
})

describe('Settings — adicionais', () => {
  it('editar entrada, parcelas e limite de km persiste na config', async () => {
    montar()

    const entrada = screen.getByLabelText('Entrada (R$)')
    fireEvent.change(entrada, { target: { value: '250' } })
    await waitFor(() => expect(obterConfig().pdf.adicionais.entrada).toBe(250))

    const parcelas = screen.getByLabelText('Parcelas')
    fireEvent.change(parcelas, { target: { value: '6' } })

    const km = screen.getByLabelText('Limite de km (deslocamento)')
    fireEvent.change(km, { target: { value: '30' } })

    const cento = screen.getByLabelText('Cento extra (R$)')
    fireEvent.change(cento, { target: { value: '40' } })

    await waitFor(() => expect(obterConfig().pdf.adicionais.parcelas).toBe(6))
    expect(obterConfig().pdf.adicionais.limiteKmDeslocamento).toBe(30)
    expect(obterConfig().pdf.adicionais.salgadoExtra).toBe(40)
    expect(screen.getByTestId('adicionais-entrada')).toHaveTextContent('250')
    expect(screen.getByTestId('adicionais-parcelas')).toHaveTextContent('6')
    expect(screen.getByTestId('adicionais-km')).toHaveTextContent('30')
  })

  it('editar o desconto à vista reflete no total à vista', async () => {
    const user = userEvent.setup()
    montar()

    const campo = screen.getByLabelText('Desconto à vista (0–1)')
    await user.clear(campo)
    await user.type(campo, '0.2')

    // 2.940 × 0,80 = 2.352
    await waitFor(() => expect(screen.getByTestId('avista-premium')).toHaveTextContent('2352'))
    expect(obterConfig().pdf.adicionais.descontoAvista).toBe(0.2)
  })
})

describe('Settings — capa', () => {
  it('editar o sobre e uma promessa persiste na config e reflete na tela', async () => {
    const user = userEvent.setup()
    montar()

    const titulo = screen.getByLabelText('Título do sobre')
    await user.clear(titulo)
    await user.type(titulo, 'Nossa história')

    const promessa = screen.getByPlaceholderText('Título da promessa 1')
    await user.clear(promessa)
    await user.type(promessa, 'Massa artesanal')

    await waitFor(() => expect(obterConfig().pdf.capa.sobreTitulo).toBe('Nossa história'))
    expect(obterConfig().pdf.capa.promessas[0]?.titulo).toBe('Massa artesanal')
    expect(screen.getByTestId('capa-titulo')).toHaveTextContent('Nossa história')
    expect(screen.getByTestId('capa-promessa-1')).toHaveTextContent('Massa artesanal')
  })

  it('editar o corpo do sobre e o rodapé persiste na config', async () => {
    montar()

    const kicker = screen.getByLabelText('Kicker do sobre')
    fireEvent.change(kicker, { target: { value: 'Desde 2010' } })

    const corpo = screen.getByLabelText('Corpo do sobre')
    fireEvent.change(corpo, { target: { value: 'Forno a lenha desde 2010.' } })

    const rodape = screen.getByLabelText('Texto do rodapé')
    fireEvent.change(rodape, { target: { value: '@manarodizio · Maná' } })

    const promessaCorpo = screen.getByPlaceholderText('Corpo da promessa 1')
    fireEvent.change(promessaCorpo, { target: { value: 'Fermentação lenta de 48h.' } })

    await waitFor(() =>
      expect(obterConfig().pdf.capa.sobreCorpo).toBe('Forno a lenha desde 2010.'),
    )
    expect(obterConfig().pdf.capa.sobreKicker).toBe('Desde 2010')
    expect(obterConfig().pdf.capa.contatoRodape).toBe('@manarodizio · Maná')
    expect(obterConfig().pdf.capa.promessas[0]?.corpo).toBe('Fermentação lenta de 48h.')
  })
})

describe('Settings — cardápio', () => {
  it('editar os salgados persiste uma linha por sabor, ignorando vazias', async () => {
    montar()

    // A textarea normaliza a cada tecla (uma linha por sabor), então o teste
    // envia o conteúdo de uma vez — o equivalente a colar a lista.
    const campo = screen.getByLabelText('Salgados customizados')
    fireEvent.change(campo, { target: { value: 'Calabresa\nMargherita\n\nQuatro Queijos' } })

    await waitFor(() =>
      expect(obterConfig().pdf.cardapio.salgadosCustomizados).toEqual([
        'Calabresa',
        'Margherita',
        'Quatro Queijos',
      ]),
    )
    expect(screen.getByTestId('cardapio-salgados')).toHaveTextContent(
      'Calabresa|Margherita|Quatro Queijos',
    )
  })

  it('editar os doces persiste na config', async () => {
    montar()

    const campo = screen.getByLabelText('Doces customizados')
    fireEvent.change(campo, { target: { value: 'Petit gateau' } })

    await waitFor(() =>
      expect(obterConfig().pdf.cardapio.docesCustomizados).toEqual(['Petit gateau']),
    )
  })
})

describe('Settings — mensagem do WhatsApp', () => {
  it('editar o template persiste e atualiza o preview com os dados do orçamento', async () => {
    montar()

    // `{` e `}` são descritores de tecla para o user-event; enviamos o
    // template de uma vez, como o atendente cola o texto.
    const campo = screen.getByLabelText('Template')
    fireEvent.change(campo, {
      target: { value: 'Oi, aqui é a {empresa}. Válido por {validadeHoras}h.' },
    })

    await waitFor(() =>
      expect(obterConfig().whatsapp.template).toBe(
        'Oi, aqui é a {empresa}. Válido por {validadeHoras}h.',
      ),
    )
    expect(screen.getByTestId('whatsapp-template')).toHaveTextContent(
      'Oi, aqui é a {empresa}. Válido por {validadeHoras}h.',
    )
    // O preview renderiza as variáveis com os valores atuais da config.
    expect(screen.getByText('Oi, aqui é a Maná Pizzas & Eventos. Válido por 48h.')).toBeInTheDocument()
  })
})


describe('Settings — Ilha de pizzas', () => {
  it('edita o preço de um item da Ilha e persiste na config', async () => {
    montar()

    const campo = screen.getByLabelText('Pizza (und)')
    fireEvent.change(campo, { target: { value: '40' } })

    await waitFor(() => expect(screen.getByTestId('ilha-pizza')).toHaveTextContent('40'))
    expect(obterConfig().pdf.ilha.itens.pizza).toBe(40)
  })

  it('edita o deslocamento da Ilha', async () => {
    montar()

    const campo = screen.getByLabelText('Deslocamento Fortaleza / Messejana (R$)')
    fireEvent.change(campo, { target: { value: '75' } })

    await waitFor(() => expect(screen.getByTestId('ilha-deslocamento')).toHaveTextContent('75'))
    expect(obterConfig().pdf.ilha.deslocamento.fortaleza).toBe(75)
  })
})
