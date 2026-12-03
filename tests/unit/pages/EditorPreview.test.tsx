import { createElement, useEffect, useRef, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('@/services/firestoreOrcamentos', async () => {
  const { fakeOrcamentosService } = await import('../../helpers/fakeOrcamentos')
  return { orcamentosService: fakeOrcamentosService }
})

const baixarPdfRodizio = vi.fn<(documento: unknown, opcoes: unknown) => Promise<void>>()
baixarPdfRodizio.mockResolvedValue(undefined)
vi.mock('@/pdf/baixarPdf', () => ({
  baixarPdfRodizio,
  baixarPdfIlha: vi.fn(() => Promise.resolve()),
}))

import { Editor } from '@/pages/Editor'
import { useOrcamento } from '@/hooks/useOrcamento'
import { renderWithProviders } from '../../helpers'
import { listarFake, resetFakeOrcamentos } from '../../helpers/fakeOrcamentos'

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
  OrcamentoPDFPrint: () => createElement('div', { 'data-testid': 'documento-pb' }),
}))
vi.mock('@/pdf/OrcamentoIlhaPDF', () => ({
  OrcamentoIlhaPDF: () => createElement('div', { 'data-testid': 'documento-ilha' }),
}))
vi.mock('@/pdf/OrcamentoIlhaPDFPrint', () => ({
  OrcamentoIlhaPDFPrint: () => createElement('div', { 'data-testid': 'documento-ilha-pb' }),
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

function montar(dados = DADOS) {
  return renderWithProviders(
    <>
      <CarregarOrcamento dados={dados} />
      <Editor />
    </>,
    { config: { validade: { horas: 24 } } },
  )
}

beforeEach(() => {
  resetFakeOrcamentos()
  baixarPdfRodizio.mockClear()
})

describe('Editor — página única do rodízio', () => {
  it('mostra as ações na própria página: preview, salvar, WhatsApp e os dois PDFs', async () => {
    montar()

    expect(await screen.findByRole('button', { name: 'Abrir preview' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Salvar orçamento no histórico' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Enviar no WhatsApp/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Baixar PDF' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'PDF preto e branco' })).toBeInTheDocument()
    // O editor continua na mesma página.
    expect(screen.getByRole('heading', { name: 'Cliente e evento' })).toBeInTheDocument()
  })

  it('bloqueia os PDFs e avisa quando faltam nome, data e local', async () => {
    montar(VAZIO)

    const colorido = await screen.findByRole('button', { name: 'Baixar PDF' })
    const pretoBranco = screen.getByRole('button', { name: 'PDF preto e branco' })

    expect(colorido).toBeDisabled()
    expect(pretoBranco).toBeDisabled()
    expect(colorido).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Preencha nome do cliente, data do evento e local para gerar o PDF.',
    )
    expect(screen.getByRole('link', { name: /Enviar no WhatsApp/ })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Salvar orçamento no histórico' }),
    ).toBeEnabled()
  })

  it('abre o preview do PDF sem sair da página e fecha voltando ao formulário', async () => {
    const user = userEvent.setup()
    montar()

    await screen.findByRole('heading', { name: 'Cliente e evento' })
    await user.click(screen.getByRole('button', { name: 'Abrir preview' }))

    const painel = await screen.findByRole('dialog')
    expect(painel).toHaveAttribute(
      'aria-label',
      'Pré-visualização do orçamento — Maria Silva',
    )
    expect(within(painel).getByTestId('pdf-viewer')).toBeInTheDocument()
    expect(within(painel).getByTestId('documento-colorido')).toBeInTheDocument()
    // O formulário continua montado por trás: não houve navegação.
    expect(screen.getByRole('heading', { name: 'Cliente e evento' })).toBeInTheDocument()

    await user.click(within(painel).getByRole('button', { name: 'Fechar preview' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Abrir preview' })).toBeInTheDocument()
  })

  it('deriva a validade do PDF da data do orçamento', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(await screen.findByRole('button', { name: 'Abrir preview' }))

    const documento = await screen.findByTestId('documento-colorido')
    expect(documento).toHaveAttribute('data-validade', '2026-10-04T12:00:00.000Z')
  })

  it('baixa o PDF colorido sem sair da página', async () => {
    const user = userEvent.setup()
    montar()

    await user.click(await screen.findByRole('button', { name: 'Baixar PDF' }))

    await waitFor(() => expect(baixarPdfRodizio).toHaveBeenCalledTimes(1))
    const chamada = baixarPdfRodizio.mock.calls[0]
    expect(chamada?.[0]).toMatchObject({ tipo: 'rodizio' })
    expect(chamada?.[1]).toEqual({
      pretoBranco: false,
      fileName: 'orcamento-mana-maria-silva.pdf',
    })
  })

  it('salva o orçamento no histórico pela barra de ações', async () => {
    const user = userEvent.setup()
    montar()

    const salvar = await screen.findByRole('button', {
      name: 'Salvar orçamento no histórico',
    })
    await user.click(salvar)

    await waitFor(() => expect(listarFake()).toHaveLength(1))
    await waitFor(() => expect(salvar).toHaveTextContent('Salvo'))
  })

  it('monta o link do WhatsApp com os dados e a condição atualizada', async () => {
    montar()

    const link = await screen.findByRole('link', { name: /Enviar no WhatsApp/ })
    const url = new URL(link.getAttribute('href') ?? '')
    const texto = url.searchParams.get('text') ?? ''

    expect(url.searchParams.get('phone')).toBe('5585999998888')
    expect(texto).toContain('Maria Silva')
    expect(texto).toContain('Fortaleza, Aldeota')
    expect(texto).toContain('à vista no Pix')
    expect(texto).not.toMatch(/% de desconto/)
    expect(texto).toContain('Válido por 24h')
  })
})
