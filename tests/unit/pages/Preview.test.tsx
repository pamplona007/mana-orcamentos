import { createElement, useEffect, useRef, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('@/services/firestoreOrcamentos', async () => {
  const { fakeOrcamentosService } = await import('../../helpers/fakeOrcamentos')
  return { orcamentosService: fakeOrcamentosService }
})

import { Preview } from '@/pages/Preview'
import { useOrcamento } from '@/hooks/useOrcamento'
import { renderWithProviders } from '../../helpers'
import {
  definirFalhaFake,
  listarFake,
  resetFakeOrcamentos,
  segurarSalvarFake,
} from '../../helpers/fakeOrcamentos'

// O PDF em si é coberto pelos testes da camada PDF/E2E. Aqui queremos a página:
// resumo, links de download, WhatsApp e persistência. Os mocks evitam subir o
// pdf.js/fontkit no jsdom e deixam os elementos acessíveis no DOM.
vi.mock('@react-pdf/renderer', () => ({
  PDFViewer: ({ children }: { children?: ReactNode }) =>
    createElement('div', { 'data-testid': 'pdf-viewer' }, children),
  PDFDownloadLink: ({
    children,
    fileName,
  }: {
    children: (state: { loading: boolean }) => ReactNode
    fileName: string
  }) =>
    createElement(
      'a',
      { href: `blob:${fileName}`, download: fileName },
      children({ loading: false }),
    ),
}))

vi.mock('@/pdf/OrcamentoPDF', () => ({
  OrcamentoPDF: ({ validadeISO }: { validadeISO: string }) =>
    createElement('div', { 'data-testid': 'documento-colorido', 'data-validade': validadeISO }),
}))

vi.mock('@/pdf/OrcamentoPDFPrint', () => ({
  OrcamentoPDFPrint: ({ validadeISO }: { validadeISO: string }) =>
    createElement('div', { 'data-testid': 'documento-pb', 'data-validade': validadeISO }),
}))

const DADOS = {
  criadoEm: '2026-10-03T12:00:00.000Z',
  cliente: { nome: 'Maria Silva', whatsapp: '(85) 99999-8888' },
  evento: {
    data: '2026-11-15',
    cidadeBairro: 'Fortaleza, Aldeota',
    observacoes: '2 vegetarianos',
  },
  convidados: { adultos: 20, criancas0a4: 2, criancas5a9: 4 },
  pagamento: 'pix' as const,
  desconto: { tipo: 'nenhum' as const, valor: 0 },
  deslocamento: { ativo: false, valor: 150 },
}

const VAZIO = {
  ...DADOS,
  cliente: { nome: '', whatsapp: '' },
  evento: { data: '', cidadeBairro: '', observacoes: '' },
}

function CarregarOrcamento({ dados }: { dados: typeof DADOS }) {
  const { load } = useOrcamento()
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  }, [load])
  useEffect(() => {
    loadRef.current(dados)
  }, [dados])
  return null
}

function Controles() {
  const { setCliente, setEvento, setConvidados } = useOrcamento()
  return (
    <>
      <button
        type="button"
        onClick={() => setCliente({ nome: 'Ana Souza', whatsapp: '(85) 98888-7777' })}
      >
        trocar cliente
      </button>
      <button
        type="button"
        onClick={() => setConvidados({ adultos: 30, criancas0a4: 0, criancas5a9: 0 })}
      >
        trocar convidados
      </button>
      <button
        type="button"
        onClick={() => {
          setCliente({ nome: 'Maria Silva', whatsapp: '' })
          setEvento({ data: '2026-11-15', cidadeBairro: 'Fortaleza, Aldeota' })
        }}
      >
        completar dados
      </button>
    </>
  )
}

function montar(dados = DADOS) {
  return renderWithProviders(
    <>
      <CarregarOrcamento dados={dados} />
      <Controles />
      <Preview />
    </>,
    { config: { validade: { horas: 24 } } },
  )
}

beforeEach(() => {
  resetFakeOrcamentos()
})

describe('Preview', () => {
  it('monta o resumo com cliente, evento e convidados', async () => {
    montar()

    expect(await screen.findByRole('heading', { name: /Maria Silva/ })).toBeInTheDocument()
    expect(screen.getByText('(85) 99999-8888')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /domingo, 15 de novembro de 2026/i }),
    ).toBeInTheDocument()
    expect(screen.getByText('Fortaleza, Aldeota')).toBeInTheDocument()
    expect(screen.getByText('2 vegetarianos')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '26 pessoas' })).toBeInTheDocument()
  })

  it('detalha a composição dos convidados', async () => {
    montar()

    const card = (await screen.findByRole('heading', { name: '26 pessoas' })).closest('section')
    expect(card).not.toBeNull()
    expect(within(card as HTMLElement).getByText(/20 adultos/)).toBeInTheDocument()
    expect(within(card as HTMLElement).getByText(/2 crianças \(0–4\) grátis/)).toBeInTheDocument()
    expect(within(card as HTMLElement).getByText(/4 crianças \(5–9\) meia/)).toBeInTheDocument()
  })

  it('mostra o viewer e os dois links de download do PDF', async () => {
    montar()

    expect(await screen.findByTestId('pdf-viewer')).toBeInTheDocument()

    const colorido = screen.getByRole('link', { name: /Baixar PDF/ })
    const pb = screen.getByRole('link', { name: /PDF preto e branco/ })

    expect(colorido).toHaveAttribute('download', 'orcamento-mana-maria-silva.pdf')
    expect(pb).toHaveAttribute('download', 'orcamento-mana-maria-silva-pb.pdf')
  })

  it('monta o link do WhatsApp com os dados do orçamento', async () => {
    montar()

    const link = await screen.findByRole('link', { name: /Enviar no WhatsApp/ })
    const url = new URL(link.getAttribute('href') ?? '')

    expect(url.origin + url.pathname).toBe('https://wa.me/')
    expect(url.searchParams.get('phone')).toBe('5585999998888')
    const texto = url.searchParams.get('text') ?? ''
    expect(texto).toContain('Maria Silva')
    expect(texto).toContain('Fortaleza, Aldeota')
    expect(texto).toContain('à vista no Pix')
    expect(texto).not.toMatch(/% de desconto/)
    expect(texto).toContain('Válido por 24h')
  })

  it('salva o orçamento no histórico', async () => {
    const user = userEvent.setup()
    montar()

    await screen.findByRole('heading', { name: /Maria Silva/ })
    await user.click(screen.getByRole('button', { name: 'Salvar orçamento no histórico' }))

    await waitFor(() => expect(listarFake()).toHaveLength(1))
    const salvos = listarFake()
    const salvo = salvos[0]
    expect(salvo?.cliente.nome).toBe('Maria Silva')
    if (salvo?.tipo !== 'rodizio') throw new Error('esperava um orçamento de rodízio')
    expect(salvo.convidados).toEqual(DADOS.convidados)
    // Premium parcelado: 20 adultos + 4 crianças 5–9 como meia = 22 equivalentes
    // × R$ 117,60 = R$ 2.587,20 (crianças 0–4 não entram).
    expect(salvo.totais.premium.total).toBeCloseTo(2587.2, 2)
    // A data do orçamento carregada é preservada ao salvar (base da validade).
    expect(salvo.criadoEm).toBe(DADOS.criadoEm)

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Salvar orçamento no histórico' }),
      ).toHaveTextContent('Salvo'),
    )
  })

  it('invalida o "Salvo" quando o nome do cliente muda', async () => {
    const user = userEvent.setup()
    montar()

    await screen.findByRole('heading', { name: /Maria Silva/ })
    await user.click(screen.getByRole('button', { name: 'Salvar orçamento no histórico' }))
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Salvar orçamento no histórico' }),
      ).toHaveTextContent('Salvo'),
    )

    await user.click(screen.getByRole('button', { name: 'trocar cliente' }))

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Salvar orçamento no histórico' }),
      ).toHaveTextContent('Salvar'),
    )
  })

  // Regressão (PAMP-232 #16): qualquer mudança que altere o orçamento
  // (convidados, desconto, deslocamento...) invalida o "Salvo".
  it('invalida o "Salvo" quando os convidados mudam', async () => {
    const user = userEvent.setup()
    montar()

    await screen.findByRole('heading', { name: /Maria Silva/ })
    await user.click(screen.getByRole('button', { name: 'Salvar orçamento no histórico' }))
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Salvar orçamento no histórico' }),
      ).toHaveTextContent('Salvo'),
    )
    await user.click(screen.getByRole('button', { name: 'trocar convidados' }))

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Salvar orçamento no histórico' }),
      ).toHaveTextContent('Salvar'),
    )
  })

  // Decisão PAMP-267 #5: a validade sai da data do orçamento + horas da config,
  // a mesma conta do Histórico — não de "agora + horas".
  it('deriva a validade do PDF da data do orçamento, não do relógio', async () => {
    montar()

    const documento = await screen.findByTestId('documento-colorido')
    expect(documento).toHaveAttribute('data-validade', '2026-10-04T12:00:00.000Z')
  })

  it('leva de volta ao editor', async () => {
    montar()

    expect(await screen.findByRole('link', { name: 'Voltar ao editor' })).toHaveAttribute(
      'href',
      '/rodizio',
    )
  })

  // Decisão PAMP-282 #15: sem nome, data e local não há download — só um aviso.
  it('bloqueia os dois PDFs e avisa quando nome, data e local estão vazios', async () => {
    montar(VAZIO)

    const colorido = await screen.findByRole('button', { name: 'Baixar PDF' })
    const pb = screen.getByRole('button', { name: 'PDF preto e branco' })

    expect(colorido).toBeDisabled()
    expect(pb).toBeDisabled()
    expect(colorido).toHaveAttribute('aria-disabled', 'true')
    expect(pb).toHaveAttribute('aria-disabled', 'true')
    expect(screen.queryByRole('link', { name: /Baixar PDF/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /PDF preto e branco/ })).not.toBeInTheDocument()

    expect(screen.getByRole('status')).toHaveTextContent(
      'Preencha nome do cliente, data do evento e local para gerar o PDF.',
    )
  })

  it('lista só o campo que falta', async () => {
    montar({ ...DADOS, evento: { ...DADOS.evento, cidadeBairro: '' } })

    expect(await screen.findByRole('button', { name: 'Baixar PDF' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Preencha local para gerar o PDF.',
    )
  })

  it('libera os PDFs e some com o aviso ao completar os campos', async () => {
    const user = userEvent.setup()
    montar(VAZIO)

    expect(await screen.findByRole('button', { name: 'Baixar PDF' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'completar dados' }))

    const colorido = await screen.findByRole('link', { name: /Baixar PDF/ })
    const pb = screen.getByRole('link', { name: /PDF preto e branco/ })
    expect(colorido).toHaveAttribute('download', 'orcamento-mana-maria-silva.pdf')
    expect(pb).toHaveAttribute('download', 'orcamento-mana-maria-silva-pb.pdf')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('mostra alerta e mantém "Salvar" quando a gravação falha', async () => {
    definirFalhaFake('escrita')
    const user = userEvent.setup()
    montar()

    await screen.findByRole('heading', { name: /Maria Silva/ })
    await user.click(screen.getByRole('button', { name: 'Salvar orçamento no histórico' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/Não foi possível salvar/)
    expect(
      screen.getByRole('button', { name: 'Salvar orçamento no histórico' }),
    ).toHaveTextContent('Salvar')
    expect(listarFake()).toHaveLength(0)
  })

  it('desabilita o botão e mostra "Salvando…" enquanto grava', async () => {
    const liberar = segurarSalvarFake()
    const user = userEvent.setup()
    montar()

    await screen.findByRole('heading', { name: /Maria Silva/ })
    const botao = screen.getByRole('button', { name: 'Salvar orçamento no histórico' })
    await user.click(botao)

    await waitFor(() => expect(botao).toBeDisabled())
    expect(botao).toHaveTextContent('Salvando…')

    await act(async () => {
      liberar()
    })

    await waitFor(() => expect(botao).toHaveTextContent('Salvo'))
    expect(botao).not.toBeDisabled()
  })

  it('mantém Salvar e WhatsApp disponíveis mesmo sem os dados obrigatórios', async () => {
    const user = userEvent.setup()
    montar(VAZIO)

    await user.click(
      await screen.findByRole('button', { name: 'Salvar orçamento no histórico' }),
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Salvar orçamento no histórico' }),
      ).toHaveTextContent('Salvo'),
    )
    expect(screen.getByRole('link', { name: /Enviar no WhatsApp/ })).toBeInTheDocument()
  })
})
